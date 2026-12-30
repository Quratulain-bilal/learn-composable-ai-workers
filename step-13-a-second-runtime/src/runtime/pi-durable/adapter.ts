import type { RoleManifest } from "../../contracts/role-manifest";
import {
  assertCapabilities,
  type RunHandle,
  type RuntimeAdapter,
  type RuntimeCapabilities,
  type RuntimeEvent,
  type StartRunInput,
  type WakeInput,
  type WaitingFor,
} from "../../contracts/runtime-port";

export type TaskWaitStore = {
  get(taskId: string): Promise<Record<string, unknown> | null>;
  put(taskId: string, patch: Record<string, unknown>): Promise<void>;
};

type RunState = {
  handle: RunHandle;
  manifest: RoleManifest;
  waitingFor?: WaitingFor;
  input?: unknown;
  budgetLimitUsd?: number;
  spentUsd: number;
  turns: number;
};

export class PiDurableRuntimeAdapter implements RuntimeAdapter {
  readonly name = "pi-durable";
  readonly capabilities: RuntimeCapabilities = {
    sleep: true,
    resume: true,
    holdBetweenCalls: true,
    cancel: true,
    streamEvents: true,
    nonClaudeModels: false,
  };

  private readonly runs = new Map<string, RunState>();
  private readonly log = new Map<string, RuntimeEvent[]>();

  constructor(
    private readonly opts: {
      taskStore: TaskWaitStore;
      now?: () => string;
      /** Optional executor to simulate/perform real work. */
      execute?: (input: StartRunInput | WakeInput & { resumed: true }, state: RunState) => Promise<{ ok: boolean; costUsd?: number; turns?: number; output?: unknown }>;
    },
  ) {}

  private now() { return (this.opts.now ?? (() => new Date().toISOString()))(); }

  private push(runId: string, ev: Omit<RuntimeEvent, "at" | "runId" | "taskId" | "tenant" | "runtime">) {
    const st = this.runs.get(runId);
    if (!st) return;
    const full: RuntimeEvent = { at: this.now(), runId, taskId: st.handle.taskId, tenant: st.handle.tenant, runtime: this.name, ...ev };
    const arr = this.log.get(runId) ?? [];
    arr.push(full);
    this.log.set(runId, arr);
  }

  assertManifest(manifest: RoleManifest): void {
    assertCapabilities(this.name, this.capabilities, manifest);
  }

  async start(input: StartRunInput): Promise<RunHandle> {
    this.assertManifest(input.manifest);
    const handle: RunHandle = { runId: input.runId, taskId: input.taskId, tenant: input.tenant, runtime: this.name, status: "running" };
    this.runs.set(input.runId, { handle, manifest: input.manifest, input: input.input, budgetLimitUsd: input.budgetLimitUsd, spentUsd: 0, turns: 0 });
    this.log.set(input.runId, []);
    this.push(input.runId, { kind: "started", detail: { taskId: input.taskId } });
    // If an executor is provided, run it; otherwise remain running until sleep/cancel.
    if (this.opts.execute) {
      await this.runExecution(input.runId, () => this.opts.execute!(input, this.runs.get(input.runId)!));
    }
    return { ...this.runs.get(input.runId)!.handle };
  }

  private async runExecution(runId: string, fn: () => Promise<{ ok: boolean; costUsd?: number; turns?: number; output?: unknown }>) {
    const st = this.runs.get(runId);
    if (!st) return;
    try {
      const r = await fn();
      st.spentUsd += r.costUsd ?? 0;
      st.turns += r.turns ?? 1;
      if (st.budgetLimitUsd !== undefined && st.spentUsd > st.budgetLimitUsd) {
        st.handle = { ...st.handle, status: "budget_stopped" };
        this.push(runId, { kind: "budget_stopped", detail: { spentUsd: st.spentUsd, budgetLimitUsd: st.budgetLimitUsd } });
        return;
      }
      st.handle = { ...st.handle, status: r.ok ? "completed" : "failed" };
      this.push(runId, { kind: r.ok ? "completed" : "failed", detail: { output: r.output as any } });
    } catch (err) {
      st.handle = { ...st.handle, status: "failed" };
      this.push(runId, { kind: "failed", detail: { error: String(err) } });
    }
  }

  async sleep(runId: string, waitingFor: WaitingFor): Promise<RunHandle> {
    const st = this.runs.get(runId);
    if (!st) throw new Error(`unknown run ${runId}`);
    // Write waitingFor to task record BEFORE sleeping (source of truth).
    const existing = (await this.opts.taskStore.get(st.handle.taskId)) ?? {};
    await this.opts.taskStore.put(st.handle.taskId, {
      ...existing,
      taskId: st.handle.taskId,
      tenant: st.handle.tenant,
      runId,
      status: "sleeping",
      waitingFor,
      updatedAt: this.now(),
    });
    st.waitingFor = waitingFor;
    st.handle = { ...st.handle, status: "sleeping" };
    this.push(runId, { kind: "slept", detail: { waitingFor: waitingFor as any } });
    return { ...st.handle };
  }

  async wake(input: WakeInput): Promise<RunHandle> {
    // Resume from task record if live state missing (restart case).
    let st = this.runs.get(input.runId);
    if (!st) {
      const rec = input.taskRecord ?? await this.opts.taskStore.get(input.taskId);
      if (!rec) throw new Error(`no task record for wake ${input.runId}`);
      // Rehydrate minimal run state from record (no fake sleep, fresh run from persisted state).
      const manifest = (rec.manifest as RoleManifest) ?? ({ worker: "unknown", version: "0.0.0", runtimeAdapter: this.name } as unknown as RoleManifest);
      const handle: RunHandle = { runId: input.runId, taskId: input.taskId, tenant: input.tenant, runtime: this.name, status: "sleeping" };
      st = { handle, manifest, input: rec.input, budgetLimitUsd: rec.budgetLimitUsd as number | undefined, spentUsd: Number(rec.spentUsd ?? 0), turns: Number(rec.turns ?? 0), waitingFor: rec.waitingFor as WaitingFor | undefined };
      this.runs.set(input.runId, st);
      this.log.set(input.runId, []);
    }
    // Idempotency: if already completed/cancelled for same event ref, don't duplicate.
    if (st.handle.status === "completed" || st.handle.status === "cancelled") {
      return { ...st.handle };
    }
    st.handle = { ...st.handle, status: "running" };
    st.waitingFor = undefined;
    await this.opts.taskStore.put(st.handle.taskId, { ...(await this.opts.taskStore.get(st.handle.taskId) ?? {}), taskId: st.handle.taskId, tenant: st.handle.tenant, runId: st.handle.runId, status: "running", waitingFor: null, updatedAt: this.now() });
    this.push(input.runId, { kind: "woken", detail: { event: input.event as any } });
    if (this.opts.execute) {
      await this.runExecution(input.runId, () => this.opts.execute!({ ...input, resumed: true }, st!));
    } else {
      st.handle = { ...st.handle, status: "completed" };
      this.push(input.runId, { kind: "completed", detail: { resumed: true } });
    }
    return { ...st.handle };
  }

  async cancel(runId: string, reason: string): Promise<RunHandle> {
    const st = this.runs.get(runId);
    if (!st) throw new Error(`unknown run ${runId}`);
    st.handle = { ...st.handle, status: "cancelled" };
    this.push(runId, { kind: "cancelled", detail: { reason } });
    await this.opts.taskStore.put(st.handle.taskId, { ...(await this.opts.taskStore.get(st.handle.taskId) ?? {}), status: "cancelled", waitingFor: null, updatedAt: this.now() });
    return { ...st.handle };
  }

  async status(runId: string): Promise<RunHandle | null> {
    const st = this.runs.get(runId);
    return st ? { ...st.handle } : null;
  }

  async events(runId: string): Promise<readonly RuntimeEvent[]> {
    return [...(this.log.get(runId) ?? [])];
  }
}

