import type {
  LoadedTask,
  RecordStore,
  RejectedOption,
  TaskOption,
  TaskRevision,
} from "./types.ts";

/**
 * Resume from the record, never from a model's memory: the task and its
 * latest revision are read before any model call, and the one alert for that
 * revision is not sent twice.
 */
export interface ResumeResult {
  readonly resumed: boolean;
  readonly taskId: string;
  readonly loaded: LoadedTask | null;
  readonly shouldNotify: boolean;
  readonly reason: string;
}

export async function resumeTask(
  store: RecordStore,
  orgId: string,
  taskId: string,
): Promise<ResumeResult> {
  const loaded = await store.loadTask(orgId, taskId);
  if (!loaded) {
    return {
      resumed: false,
      taskId,
      loaded: null,
      shouldNotify: false,
      reason: "no task with that ID for this tenant",
    };
  }
  const shouldNotify = loaded.revision !== null && loaded.revision.notifiedAt === undefined;
  return {
    resumed: true,
    taskId,
    loaded,
    shouldNotify,
    reason: shouldNotify
      ? "the latest revision has not been notified yet"
      : "the latest revision was already notified; a restart repeats nothing",
  };
}

/**
 * The only way into a duty run: reload the record first, and call the model
 * work only when the task exists for this tenant. A missing task means no
 * model call at all.
 */
export async function startFromRecord<T>(
  store: RecordStore,
  orgId: string,
  taskId: string,
  run: (loaded: LoadedTask) => Promise<T>,
): Promise<{ started: boolean; result?: T; reason: string }> {
  const resumed = await resumeTask(store, orgId, taskId);
  if (!resumed.resumed || !resumed.loaded) {
    return { started: false, reason: resumed.reason };
  }
  return { started: true, result: await run(resumed.loaded), reason: resumed.reason };
}

/**
 * A new bank row invalidates what the owner was shown: every earlier
 * revision is marked stale and its pending or approved draft is voided.
 * A correction revision can be written in the same call, so the owner is
 * asked to approve the current figures, never the stale ones.
 */
export async function onBankRow(input: {
  store: RecordStore;
  orgId: string;
  taskId: string;
  at: string;
  correction?: {
    options: readonly TaskOption[];
    rejected: readonly RejectedOption[];
    reason: string;
    draftId?: string;
  };
}): Promise<{
  staleRevisions: number;
  voidedDrafts: number;
  revision: TaskRevision | null;
}> {
  const stale = await input.store.markTaskStale({
    orgId: input.orgId,
    taskId: input.taskId,
    at: input.at,
  });
  const revision = input.correction
    ? await input.store.appendRevision({
        orgId: input.orgId,
        taskId: input.taskId,
        options: input.correction.options,
        rejected: input.correction.rejected,
        reason: input.correction.reason,
        ...(input.correction.draftId ? { draftId: input.correction.draftId } : {}),
        at: input.at,
      })
    : null;
  return { ...stale, revision };
}

/** Send the one alert for the latest revision; a second call is a no-op. */
export async function notifyOnce(
  store: RecordStore,
  orgId: string,
  taskId: string,
  at: string,
): Promise<boolean> {
  const loaded = await store.loadTask(orgId, taskId);
  if (!loaded?.revision || loaded.revision.notifiedAt) return false;
  await store.markRevisionNotified({
    orgId,
    taskId,
    revision: loaded.revision.revision,
    at,
  });
  return true;
}
