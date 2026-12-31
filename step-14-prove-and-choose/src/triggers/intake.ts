/**
 * The queue intake (step 6): a source event arrives through the queue at
 * least once, and the intake claims its event key with a lease before
 * anything else. A duplicate delivery while the lease is live does nothing;
 * a crash leaves the key claimable again once the lease runs out; the lease
 * is timed on the clock the caller passes in, so tests are exact.
 */
import { z } from "zod";
import { SourceEvent, sourceEventIdOf } from "./dedupe.ts";
import { actionKeyFor, type ActionKeyStore } from "./action-keys.ts";
import { isQuiet, localParts, quietEndsAt, type QuietHours } from "./schedule.ts";
import { taskIdFor, type AmbientTask, type Draft, type InboxEntry, type RecordStore, type TaskRevision } from "../records/types.ts";

/** What the sources Worker puts on the queue. */
export const QueueMessage = SourceEvent.extend({
  dutyVersion: z.number().int().min(1),
  /** The transport's own ID for this delivery; a retry keeps it. */
  queueMessageId: z.string().optional(),
});
export type QueueMessage = z.infer<typeof QueueMessage>;

export type ClaimResult =
  | { status: "claimed" }
  | { status: "reclaimed" }
  | { status: "duplicate"; state: "processing" | "done" };

export interface LeaseInput {
  readonly orgId: string;
  readonly dutyId: string;
  readonly sourceEventId: string;
  readonly taskId: string;
  readonly now: string;
  readonly leaseMs: number;
}

export interface LeaseStore {
  claim(input: LeaseInput): Promise<ClaimResult>;
  finish(input: {
    orgId: string;
    dutyId: string;
    sourceEventId: string;
    now: string;
  }): Promise<void>;
}

export class MemoryLeaseStore implements LeaseStore {
  private readonly rows = new Map<
    string,
    { state: "processing" | "done"; leaseUntilMs: number; taskId: string; claimedAt: string }
  >();

  async claim(input: LeaseInput): Promise<ClaimResult> {
    const key = `${input.orgId}\u0000${input.dutyId}\u0000${input.sourceEventId}`;
    const nowMs = Date.parse(input.now);
    if (Number.isNaN(nowMs)) throw new Error(`the worker clock is not a time: ${input.now}`);
    const row = this.rows.get(key);
    if (!row) {
      this.rows.set(key, {
        state: "processing",
        leaseUntilMs: nowMs + input.leaseMs,
        taskId: input.taskId,
        claimedAt: input.now,
      });
      return { status: "claimed" };
    }
    if (row.state === "done") return { status: "duplicate", state: "done" };
    if (row.leaseUntilMs > nowMs) return { status: "duplicate", state: "processing" };
    // The lease ran out: the crash left it claimable, and the retry takes over.
    this.rows.set(key, {
      state: "processing",
      leaseUntilMs: nowMs + input.leaseMs,
      taskId: input.taskId,
      claimedAt: input.now,
    });
    return { status: "reclaimed" };
  }

  async finish(input: {
    orgId: string;
    dutyId: string;
    sourceEventId: string;
    now: string;
  }): Promise<void> {
    const key = `${input.orgId}\u0000${input.dutyId}\u0000${input.sourceEventId}`;
    const row = this.rows.get(key);
    if (!row || row.state === "done") return;
    row.state = "done";
    row.leaseUntilMs = Date.parse(input.now);
  }

  stateOf(orgId: string, dutyId: string, sourceEventId: string): "processing" | "done" | null {
    return this.rows.get(`${orgId}\u0000${dutyId}\u0000${sourceEventId}`)?.state ?? null;
  }
}

export interface DutyContext {
  /** The tenant's zone; quiet hours are wall clock in it. */
  readonly tz?: string;
  /** Read from the duty envelope; absent = the duty has no quiet hours. */
  readonly quietHours?: QuietHours;
}

export interface IntakeDeps {
  readonly lease: LeaseStore;
  readonly records: RecordStore;
  readonly actionKeys: ActionKeyStore;
  /**
   * The duty run for one event: it prepares the work and returns one alert
   * (draft and inbox entry) per task it touched. It writes nothing itself -
   * the intake saves each alert with its task and revision in one
   * transaction. One run per event: the stand-in for where the model is
   * called, so tests can count model calls without a key.
   */
  readonly runDuty?: (input: {
    tasks: Array<{ task: AmbientTask; revision: TaskRevision | null; nextRevision: number }>;
    message: QueueMessage;
    at: string;
  }) => Promise<Array<{ taskId: string; draft: Draft; entry: InboxEntry }>>;
  readonly notify?: (input: {
    orgId: string;
    sourceEventId: string;
    tasks: Array<{ task: AmbientTask; revision: TaskRevision }>;
  }) => void;
  /** The duty's zone and quiet hours, so the gate reads them from the duty. */
  readonly dutyContext?: (input: { orgId: string; dutyId: string }) => DutyContext | null;
  /**
   * Whether code judges this event urgent enough to break quiet hours.
   * Step 7 replaced "bank events bypass quiet hours" with this test:
   * a commitment at risk with less than L left after 07:00. Default: false.
   */
  readonly isUrgent?: (input: { message: QueueMessage; now: string }) => boolean;
  /** Hold a notification until quiet hours end instead of sending it now. */
  readonly holdNotification?: (input: {
    orgId: string;
    sourceEventId: string;
    tasks: Array<{ task: AmbientTask; revision: TaskRevision }>;
    until: string;
    detectedAt: string;
  }) => void;
  readonly report?: (input: { orgId: string; message: string; day: string }) => void;
}

export interface IntakeResult {
  /** "retried" = a claim whose lease had expired; the work finished once. */
  status: "processed" | "retried" | "duplicate" | "unverifiable" | "reported";
  sourceEventId: string | null;
  tasksOpened: number;
  tasksRevised: number;
  notified: boolean;
  /** Set when quiet hours held the notification; it flushes at this instant. */
  deferredUntil?: string;
  /** Duty runs - each one is where a model would be called. */
  modelCalls: number;
  report?: string;
}

const DEFAULT_LEASE_MS = 5 * 60_000;

/** Task keys an event opens: invoice-keyed for mail with invoices, else its event ID. */
function taskKeysFor(message: QueueMessage, sourceEventId: string): string[] {
  if (message.source === "mail") {
    const claims = message.mail?.invoices ?? [];
    const withNumber = claims.filter((claim) => claim.invoiceNumber?.trim());
    if (withNumber.length > 0) {
      return withNumber.map((claim) => `inv:${claim.supplier}#${claim.invoiceNumber?.trim()}`);
    }
    if (claims.length > 0) {
      // An invoice was claimed but its number is missing: one event task,
      // flagged by the run - never merged on content.
      return [sourceEventId];
    }
    // No invoice to chase (a receipt): the event is keyed and deduplicated,
    // but it opens no task, no run and no notification.
    return [];
  }
  return [sourceEventId];
}

export async function processQueueMessage(
  deps: IntakeDeps,
  raw: QueueMessage,
  now: string,
  leaseMs: number = DEFAULT_LEASE_MS,
): Promise<IntakeResult> {
  const message = QueueMessage.parse(raw);
  const day = now.slice(0, 10);
  const identity = sourceEventIdOf(message);

  if ("unverifiable" in identity) {
    const reportMessage = `Unverifiable ${message.source} event for ${message.dutyId}: ${identity.unverifiable}. No task and no notification; reported the same day.`;
    // With the transport's own ID the redelivery of the same message is
    // suppressed after the first report; without it, every delivery reports.
    if (message.queueMessageId) {
      const claim = await deps.lease.claim({
        orgId: message.orgId,
        dutyId: message.dutyId,
        sourceEventId: `qm:${message.queueMessageId}`,
        taskId: "",
        now,
        leaseMs,
      });
      if (claim.status !== "claimed") {
        return {
          status: "duplicate",
          sourceEventId: null,
          tasksOpened: 0,
          tasksRevised: 0,
          notified: false,
          modelCalls: 0,
        };
      }
      await deps.lease.finish({
        orgId: message.orgId,
        dutyId: message.dutyId,
        sourceEventId: `qm:${message.queueMessageId}`,
        now,
      });
    }
    deps.report?.({ orgId: message.orgId, message: reportMessage, day });
    return {
      status: "reported",
      sourceEventId: null,
      tasksOpened: 0,
      tasksRevised: 0,
      notified: false,
      modelCalls: 0,
      report: reportMessage,
    };
  }

  const sourceEventId = identity.id;
  const firstTaskId = taskIdFor(message.dutyId, taskKeysFor(message, sourceEventId)[0] ?? sourceEventId);
  const claim = await deps.lease.claim({
    orgId: message.orgId,
    dutyId: message.dutyId,
    sourceEventId,
    taskId: firstTaskId,
    now,
    leaseMs,
  });
  if (claim.status === "duplicate") {
    return {
      status: "duplicate",
      sourceEventId,
      tasksOpened: 0,
      tasksRevised: 0,
      notified: false,
      modelCalls: 0,
    };
  }

  const summary = message.mail?.subject ?? `${message.source} event`;
  const touched: Array<{ task: AmbientTask; revision: TaskRevision }> = [];
  let tasksOpened = 0;
  let tasksRevised = 0;

  // What each task key is right now, read-only: nothing is written until the
  // alert is ready, so the task and its alert go in together.
  const prepared: Array<{
    taskKey: string;
    taskId: string;
    loaded: Awaited<ReturnType<RecordStore["loadTask"]>>;
    nextRevision: number;
  }> = [];
  for (const taskKey of taskKeysFor(message, sourceEventId)) {
    const taskId = taskIdFor(message.dutyId, taskKey);
    const loaded = await deps.records.loadTask(message.orgId, taskId);
    prepared.push({
      taskKey,
      taskId,
      loaded,
      nextRevision: loaded?.revision ? loaded.revision.revision + 1 : 1,
    });
  }

  const openInput = (taskKey: string, taskId: string) => ({
    orgId: message.orgId,
    dutyId: message.dutyId,
    dutyVersion: message.dutyVersion,
    sourceEventId: taskKey,
    taskId,
    summary,
    options: [] as const,
    rejected: [] as const,
    reason: "opened by the queue intake",
    at: now,
  });
  const appendInput = (taskId: string) => ({
    orgId: message.orgId,
    taskId,
    options: [] as const,
    rejected: [] as const,
    reason: "a new event reached this task",
    at: now,
  });

  let modelCalls = 0;
  if (deps.runDuty && prepared.length > 0) {
    modelCalls += 1; // counted before the run: a crashed run still spent a call
    const outputs = await deps.runDuty({
      tasks: prepared.map((p) => ({
        task: p.loaded?.task ?? previewTask(p.taskId, p.taskKey, message, summary, now),
        revision: p.loaded?.revision ?? null,
        nextRevision: p.nextRevision,
      })),
      message,
      at: now,
    });
    for (const p of prepared) {
      const out = Array.isArray(outputs) ? outputs.find((o) => o.taskId === p.taskId) : undefined;
      if (!out) continue;
      if (out.draft.revision !== p.nextRevision || out.entry.revision !== p.nextRevision) {
        throw new Error("the duty run's alert must belong to the revision it is opening");
      }
      // One transaction: the task (opened or revised), its revision, the
      // draft and the inbox entry - a crash leaves none of them.
      const saved = await deps.records.saveAlert({
        ...(p.loaded ? { revision: appendInput(p.taskId) } : { open: openInput(p.taskKey, p.taskId) }),
        draft: out.draft,
        entry: out.entry,
      });
      if (saved.created) tasksOpened += 1;
      else tasksRevised += 1;
      touched.push({ task: saved.task, revision: saved.revision });
    }
  } else {
    // No duty run to prepare an alert: the task records still move.
    for (const p of prepared) {
      if (p.loaded) {
        const revision = await deps.records.appendRevision(appendInput(p.taskId));
        tasksRevised += 1;
        touched.push({ task: p.loaded.task, revision });
      } else {
        const opened = await deps.records.openTaskFromEvent(openInput(p.taskKey, p.taskId));
        tasksOpened += 1;
        touched.push({ task: opened.task, revision: opened.revision });
      }
    }
  }

  // One notification per event, one action key, however many tasks it touched.
  // An event with no task at all (a receipt) has nothing to say: no ping.
  const notifyKey = actionKeyFor({
    orgId: message.orgId,
    kind: "notify",
    subject: `${message.dutyId}|${sourceEventId}`,
    revision: 0,
  });
  let notified = false;
  let deferredUntil: string | undefined;
  if (touched.length > 0 && (await deps.actionKeys.claim(notifyKey, now))) {
    const context = deps.dutyContext?.({ orgId: message.orgId, dutyId: message.dutyId }) ?? null;
    const quiet =
      context?.tz !== undefined && context.quietHours !== undefined
        ? isQuiet(localParts(now, context.tz), context.quietHours)
        : false;
    // Urgency is code's call (commitment at risk and little time left), never
    // the message's source or a word in it: a supplier writing URGENT is data.
    const urgent = deps.isUrgent?.({ message, now }) === true;
    if (quiet && !urgent && context?.tz !== undefined && context.quietHours !== undefined && deps.holdNotification) {
      deferredUntil = quietEndsAt(now, context.tz, context.quietHours);
      deps.holdNotification({
        orgId: message.orgId,
        sourceEventId,
        tasks: touched,
        until: deferredUntil,
        detectedAt: now,
      });
    } else {
      notified = true;
      deps.notify?.({ orgId: message.orgId, sourceEventId, tasks: touched });
      for (const item of touched) {
        await deps.records.markRevisionNotified({
          orgId: message.orgId,
          taskId: item.task.taskId,
          revision: item.revision.revision,
          at: now,
        });
      }
    }
  }

  // Done only after everything succeeded: a crash anywhere above leaves the
  // key claimable again once its lease runs out.
  await deps.lease.finish({
    orgId: message.orgId,
    dutyId: message.dutyId,
    sourceEventId,
    now,
  });

  return {
    status: claim.status === "reclaimed" ? "retried" : "processed",
    sourceEventId,
    tasksOpened,
    tasksRevised,
    notified,
    ...(deferredUntil !== undefined ? { deferredUntil } : {}),
    modelCalls,
  };
}

/**
 * Notifications quiet hours held: one slot per event (the action key was
 * already claimed, so a redelivery cannot hold a second copy), flushed by
 * whoever wakes the worker at the end of quiet hours - the alarm in
 * `DutyRunDO` is the durable form; this store is the isolate-local one the
 * tests and the consumer use today.
 */
export class HeldNotifications {
  private readonly held = new Map<
    string,
    {
      orgId: string;
      sourceEventId: string;
      tasks: Array<{ task: AmbientTask; revision: TaskRevision }>;
      until: string;
      detectedAt: string;
      /** The held item escalates here even if no new event arrives. */
      escalateAt?: string;
    }
  >();

  hold(input: {
    orgId: string;
    sourceEventId: string;
    tasks: Array<{ task: AmbientTask; revision: TaskRevision }>;
    until: string;
    detectedAt: string;
    escalateAt?: string;
  }): void {
    const key = `${input.orgId}\u0000${input.sourceEventId}`;
    if (!this.held.has(key)) this.held.set(key, input);
  }

  get pending(): number {
    return this.held.size;
  }

  /**
   * Send everything that is due: the quiet window ended, or the item reached
   * its escalate_at (deadline - L) and goes out early, still marked with the
   * time it was detected. Returns how many went out.
   */
  async flushDue(
    now: string,
    notify: (input: {
      orgId: string;
      sourceEventId: string;
      tasks: Array<{ task: AmbientTask; revision: TaskRevision }>;
      detectedAt: string;
      releasedBecause: "quiet-hours-ended" | "escalated";
    }) => void,
    markNotified?: (input: { orgId: string; taskId: string; revision: number; at: string }) => Promise<void>,
  ): Promise<number> {
    const nowMs = Date.parse(now);
    let flushed = 0;
    for (const [key, entry] of [...this.held]) {
      const escalated =
        entry.escalateAt !== undefined && nowMs >= Date.parse(entry.escalateAt);
      if (!escalated && nowMs < Date.parse(entry.until)) continue;
      this.held.delete(key);
      notify({
        orgId: entry.orgId,
        sourceEventId: entry.sourceEventId,
        tasks: entry.tasks,
        detectedAt: entry.detectedAt,
        releasedBecause: escalated ? "escalated" : "quiet-hours-ended",
      });
      if (markNotified) {
        for (const item of entry.tasks) {
          await markNotified({
            orgId: entry.orgId,
            taskId: item.task.taskId,
            revision: item.revision.revision,
            at: now,
          });
        }
      }
      flushed += 1;
    }
    return flushed;
  }
}

/** The task a new event will open, as the run sees it before it is saved. */
function previewTask(
  taskId: string,
  taskKey: string,
  message: QueueMessage,
  summary: string,
  at: string,
): AmbientTask {
  return {
    orgId: message.orgId,
    taskId,
    dutyId: message.dutyId,
    dutyVersion: message.dutyVersion,
    eventKey: `${message.dutyId}|${taskKey}`,
    status: "awaiting_decision",
    summary,
    openedAt: at,
    updatedAt: at,
    restarts: 0,
  };
}
