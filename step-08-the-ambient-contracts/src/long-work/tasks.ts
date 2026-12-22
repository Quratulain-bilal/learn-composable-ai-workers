/**
 * Tasks (step 23): a long tool call becomes a job with a handle.
 * The handle is the step 19 Workflow instance ID. Status lives in a
 * company-scoped TaskStore so get_job_status and (when the SDK gains a
 * runtime) tasks/get read the same row. Another company never sees it.
 */

import { processInstanceId } from "../process-id";
import { startOnce, type WorkflowStarter } from "../start-once";

export type TaskStatus =
  | "running"
  | "waiting_for_you"
  | "ready_to_approve"
  | "complete"
  | "failed"
  | "stopped";

export interface TaskRecord {
  taskId: string;
  companyId: string;
  /** Person who started the job; re-checked before consequential steps. */
  startedBy: string;
  period: string;
  status: TaskStatus;
  startedAt: string;
  updatedAt: string;
  /** Short summary only — never record contents. */
  summary: string;
  result?: Record<string, unknown>;
}

export interface TaskStore {
  put(task: TaskRecord): Promise<void>;
  get(taskId: string): Promise<TaskRecord | null>;
}

/** In-memory store for tests and local; Neon/DO replaces it later. */
export class MemoryTaskStore implements TaskStore {
  private readonly rows = new Map<string, TaskRecord>();

  async put(task: TaskRecord): Promise<void> {
    this.rows.set(task.taskId, { ...task });
  }

  async get(taskId: string): Promise<TaskRecord | null> {
    const row = this.rows.get(taskId);
    return row ? { ...row } : null;
  }
}

export interface StartCloseTaskInput {
  companyId: string;
  userId: string;
  period: string;
  workflows: WorkflowStarter;
  store: TaskStore;
  now?: Date;
}

export interface StartCloseTaskResult {
  taskId: string;
  created: boolean;
  status: TaskStatus;
  summary: string;
  /** Tenant envelope written onto the Workflow params. */
  envelope: { companyId: string; userId: string; period: string; startedBy: string };
}

/**
 * Start the monthly-close Workflow once and record the task handle.
 * Returns immediately with status "running" — never waits for the run.
 */
export async function startCloseTask(
  input: StartCloseTaskInput,
): Promise<StartCloseTaskResult> {
  const { companyId, userId, period, workflows, store } = input;
  const now = (input.now ?? new Date()).toISOString();
  const taskId = processInstanceId(companyId, period);
  const envelope = {
    companyId,
    userId,
    period,
    startedBy: userId,
  };
  const result = await startOnce(workflows, taskId, {
    companyId,
    period,
    startedBy: userId,
  });
  const existing = await store.get(taskId);
  const task: TaskRecord = {
    taskId,
    companyId,
    startedBy: userId,
    period,
    status: result.created ? "running" : (existing?.status ?? "running"),
    startedAt: existing?.startedAt ?? now,
    updatedAt: now,
    summary: result.created
      ? `Close ${period} started; workflow ${taskId} is running.`
      : `Close ${period} already running as ${taskId}.`,
  };
  await store.put(task);
  return {
    taskId,
    created: result.created,
    status: task.status,
    summary: task.summary,
    envelope,
  };
}

export interface JobStatusResult {
  ok: boolean;
  taskId?: string;
  status?: TaskStatus;
  period?: string;
  summary?: string;
  result?: Record<string, unknown>;
  recentEvents?: Array<Record<string, unknown>>;
  error?: string;
}

/**
 * Status for the signed-in company only. A handle from another company
 * is indistinguishable from an unknown handle (no existence leak).
 * When the in-memory row is gone (new isolate), the Workflow instance
 * ID pattern `company_<cid>_close_<yyyy-mm>` recovers status without
 * leaking another tenant's handle.
 */
export async function getJobStatus(input: {
  taskId: string;
  companyId: string;
  store: TaskStore;
  recentEvents?: Array<Record<string, unknown>>;
  /** Optional live Workflow reader used when the memory row is missing. */
  workflows?: { get(id: string): Promise<{ id: string; status?: unknown }> };
}): Promise<JobStatusResult> {
  const task = await input.store.get(input.taskId);
  if (task) {
    if (task.companyId !== input.companyId) {
      return {
        ok: false,
        error: "No job with that handle for this company. Check the id you were given.",
      };
    }
    return {
      ok: true,
      taskId: task.taskId,
      status: task.status,
      period: task.period,
      summary: task.summary,
      ...(task.result ? { result: task.result } : {}),
      ...(input.recentEvents ? { recentEvents: input.recentEvents } : {}),
    };
  }

  // Recover from the deterministic handle: company_<cid>_close_<yyyy-mm>
  // only when the embedded company matches the caller (no cross-tenant leak).
  const recovered = parseCloseTaskId(input.taskId);
  if (!recovered || recovered.companyId !== input.companyId) {
    return {
      ok: false,
      error: "No job with that handle for this company. Check the id you were given.",
    };
  }
  let status: TaskStatus = "running";
  if (input.workflows) {
    try {
      const inst = await input.workflows.get(input.taskId);
      const raw = String(
        typeof inst.status === "function"
          ? (await (inst.status as () => Promise<{ status?: string }>)())?.status
          : inst.status ?? "running",
      );
      status =
        raw === "complete"
          ? "complete"
          : raw === "failed" || raw === "errored" || raw === "terminated"
            ? "failed"
            : raw === "paused" || raw === "waiting"
              ? "waiting_for_you"
              : "running";
    } catch {
      status = "running";
    }
  }
  const summary = `Close ${recovered.period} job ${input.taskId}: ${status}.`;
  // Rehydrate the store so the next call is cheap.
  await input.store.put({
    taskId: input.taskId,
    companyId: input.companyId,
    startedBy: "",
    period: recovered.period,
    status,
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    summary,
  });
  return {
    ok: true,
    taskId: input.taskId,
    status,
    period: recovered.period,
    summary,
    ...(input.recentEvents ? { recentEvents: input.recentEvents } : {}),
  };
}

/** Parse `company_<cid>_close_<yyyy-mm>` (colons already hyphenated). */
export function parseCloseTaskId(
  taskId: string,
): { companyId: string; period: string } | null {
  const m = /^company_(.+)_close_(\d{4}-\d{2})$/.exec(taskId);
  if (!m || !m[1] || !m[2]) return null;
  return { companyId: m[1], period: m[2] };
}

/** Update status (Workflow / event listeners). Refuses cross-tenant writes. */
export async function updateTaskStatus(input: {
  taskId: string;
  companyId: string;
  store: TaskStore;
  status: TaskStatus;
  summary?: string;
  result?: Record<string, unknown>;
  now?: Date;
}): Promise<TaskRecord | null> {
  const task = await input.store.get(input.taskId);
  if (!task || task.companyId !== input.companyId) return null;
  const next: TaskRecord = {
    ...task,
    status: input.status,
    updatedAt: (input.now ?? new Date()).toISOString(),
    ...(input.summary ? { summary: input.summary } : {}),
    ...(input.result ? { result: input.result } : {}),
  };
  await input.store.put(next);
  return next;
}
