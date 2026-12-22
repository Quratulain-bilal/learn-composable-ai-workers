/**
 * The business record's contracts (step 4): duties, event keys, tasks,
 * revisions and drafts. Every row carries org_id, and the org comes from
 * identity, never from model input.
 */

export type DutyStatus = "active" | "paused" | "cancelled";
export type TaskStatus = "open" | "awaiting_decision" | "paused" | "done" | "cancelled";
export type DraftStatus = "pending" | "approved" | "sent" | "discarded";

export interface Duty {
  readonly orgId: string;
  readonly dutyId: string;
  readonly name: string;
  readonly version: number;
  readonly status: DutyStatus;
  readonly ownerId: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface EventKey {
  readonly orgId: string;
  readonly dutyId: string;
  readonly sourceEventId: string;
  readonly taskId: string;
  readonly claimedAt: string;
}

export interface AmbientTask {
  readonly orgId: string;
  readonly taskId: string;
  readonly dutyId: string;
  /** The duty version the task ran under, so a later change can't alter its meaning. */
  readonly dutyVersion: number;
  readonly eventKey: string;
  readonly status: TaskStatus;
  readonly summary: string;
  readonly openedAt: string;
  readonly updatedAt: string;
  /** How many times the worker came back to this task after a restart. */
  readonly restarts: number;
}

export interface TaskOption {
  readonly id: string;
  readonly description: string;
  readonly figures: Readonly<Record<string, string>>;
  readonly labels: readonly string[];
  readonly sources: readonly string[];
}

export interface RejectedOption {
  readonly id: string;
  readonly description: string;
  readonly reasons: readonly string[];
}

export interface TaskRevision {
  readonly orgId: string;
  readonly taskId: string;
  readonly revision: number;
  readonly options: readonly TaskOption[];
  readonly rejected: readonly RejectedOption[];
  readonly draftId?: string;
  readonly reason: string;
  /** A later source made this revision stale; a new revision replaces it. */
  readonly staleAt?: string;
  /** When the one alert for this revision went out; a restart must not repeat it. */
  readonly notifiedAt?: string;
  readonly createdAt: string;
}

export interface Draft {
  readonly orgId: string;
  readonly draftId: string;
  readonly taskId: string;
  readonly revision: number;
  readonly recipient: string;
  readonly body: string;
  readonly status: DraftStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface LoadedTask {
  readonly task: AmbientTask;
  readonly revision: TaskRevision | null;
  readonly draft: Draft | null;
}

/** The work-list entry that shows a draft to its one reviewer (step 6). */
export interface InboxEntry {
  readonly orgId: string;
  readonly entryId: string;
  readonly taskId: string;
  readonly revision: number;
  readonly createdAt: string;
}

/** A task ID is deterministic from the tenant, the duty and the source event. */
export function taskIdFor(dutyId: string, sourceEventId: string): string {
  return `task:${dutyId}:${sourceEventId}`;
}

export function assertOrg(orgId: string): void {
  if (!orgId.startsWith("org:") || orgId.length <= 4) {
    throw new Error("the tenant must come from identity, as org:<id>");
  }
}

export interface OpenTaskInput {
  readonly orgId: string;
  readonly dutyId: string;
  readonly dutyVersion: number;
  readonly sourceEventId: string;
  readonly taskId: string;
  readonly summary: string;
  readonly options: readonly TaskOption[];
  readonly rejected: readonly RejectedOption[];
  readonly reason: string;
  readonly at: string;
}

export interface OpenTaskResult {
  readonly created: boolean;
  readonly task: AmbientTask;
  readonly revision: TaskRevision;
}

/** One alert's whole write: a task (opened or revised), its revision, the draft and the inbox entry. */
export interface SaveAlertInput {
  /** The task is new: claim its event and open it. */
  readonly open?: OpenTaskInput;
  /** The task exists: append this revision to it. */
  readonly revision?: {
    readonly orgId: string;
    readonly taskId: string;
    readonly options: readonly TaskOption[];
    readonly rejected: readonly RejectedOption[];
    readonly reason: string;
    readonly draftId?: string;
    readonly at: string;
  };
  readonly draft: Draft;
  readonly entry: InboxEntry;
}

export interface SaveAlertResult {
  readonly created: boolean;
  readonly task: AmbientTask;
  readonly revision: TaskRevision;
  readonly draft: Draft;
  readonly entry: InboxEntry;
}

export interface RecordStore {
  /** Claim an event once per tenant and duty; a duplicate resumes its task. */
  openTaskFromEvent(input: OpenTaskInput): Promise<OpenTaskResult>;
  appendRevision(input: {
    orgId: string;
    taskId: string;
    options: readonly TaskOption[];
    rejected: readonly RejectedOption[];
    reason: string;
    draftId?: string;
    at: string;
  }): Promise<TaskRevision>;
  saveDraft(draft: Draft): Promise<Draft>;
  /** The draft and its inbox entry are saved together or not at all. */
  saveDraftWithEntry(
    draft: Draft,
    entry: InboxEntry,
  ): Promise<{ draft: Draft; entry: InboxEntry }>;
  /**
   * One alert, one transaction: the task (opened or revised), its revision,
   * the draft and the inbox entry commit together or none of them does.
   */
  saveAlert(input: SaveAlertInput): Promise<SaveAlertResult>;
  markRevisionNotified(input: {
    orgId: string;
    taskId: string;
    revision: number;
    at: string;
  }): Promise<void>;
  markTaskRestarted(input: { orgId: string; taskId: string; at: string }): Promise<void>;
  /** A new source makes earlier revisions stale and voids their approvals. */
  markTaskStale(input: {
    orgId: string;
    taskId: string;
    at: string;
  }): Promise<{ staleRevisions: number; voidedDrafts: number }>;
  loadTask(orgId: string, taskId: string): Promise<LoadedTask | null>;
  listTasks(orgId: string): Promise<AmbientTask[]>;
  counts(orgId: string): Promise<{ tasks: number; revisions: number; drafts: number }>;
}
