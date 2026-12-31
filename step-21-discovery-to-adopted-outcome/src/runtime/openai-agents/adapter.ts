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
import type { TaskWaitStore } from "../pi-durable/adapter";

type RunState = { handle: RunHandle; manifest: RoleManifest; spentUsd: number; turns: number; input?: unknown; budgetLimitUsd?: number; };

export class OpenAIAgentsRuntimeAdapter implements RuntimeAdapter {
  readonly name = "openai-agents";
  // Honest: cannot durably hold sleep in-process; resume is via task record (fresh run).
  readonly capabilities: RuntimeCapabilities = {
    sleep: false,
    resume: true,
    holdBetweenCalls: false,
    cancel: true,
    streamEvents: true,
    nonClaudeModels: true,
  };
  private readonly runs = new Map<string, RunState>();
  private readonly log = new Map<string, RuntimeEvent[]>();
  constructor(private readonly opts: { taskStore: TaskWaitStore; now?: () => string; execute?: (input: any, state: RunState) => Promise<{ ok: boolean; costUsd?: number; turns?: number; output?: unknown }>; }) {}
  private now() { return (this.opts.now ?? (() => new Date().toISOString()))(); }
  private push(runId: string, ev: Omit<RuntimeEvent, "at" | "runId" | "taskId" | "tenant" | "runtime">) {
    const st = this.runs.get(runId); if (!st) return;
    const arr = this.log.get(runId) ?? [];
    arr.push({ at: this.now(), runId, taskId: st.handle.taskId, tenant: st.handle.tenant, runtime: this.name, ...ev });
    this.log.set(runId, arr);
  }
  assertManifest(manifest: RoleManifest): void { assertCapabilities(this.name, this.capabilities, manifest); }
  async start(input: StartRunInput): Promise<RunHandle> {
    this.assertManifest(input.manifest);
    const handle: RunHandle = { runId: input.runId, taskId: input.taskId, tenant: input.tenant, runtime: this.name, status: "running" };
    this.runs.set(input.runId, { handle, manifest: input.manifest, spentUsd: 0, turns: 0, input: input.input, budgetLimitUsd: input.budgetLimitUsd });
    this.log.set(input.runId, []); this.push(input.runId, { kind: "started" });
    if (this.opts.execute) {
      const st = this.runs.get(input.runId)!;
      const r = await this.opts.execute(input, st); st.spentUsd += r.costUsd ?? 0; st.turns += r.turns ?? 1;
      if (st.budgetLimitUsd !== undefined && st.spentUsd > st.budgetLimitUsd) { st.handle = { ...st.handle, status: "budget_stopped" }; this.push(input.runId, { kind: "budget_stopped", detail: { spentUsd: st.spentUsd, budgetLimitUsd: st.budgetLimitUsd } }); }
      else { st.handle = { ...st.handle, status: r.ok ? "completed" : "failed" }; this.push(input.runId, { kind: r.ok ? "completed" : "failed", detail: { output: r.output as any } }); }
    }
    return { ...this.runs.get(input.runId)!.handle };
  }
  async sleep(_runId: string, _waitingFor: WaitingFor): Promise<RunHandle> {
    throw new Error("runtime openai-agents lacks capability sleep; resume from task record on wake");
  }
  async wake(input: WakeInput): Promise<RunHandle> {
    // No durable sleep: resume fresh from task record (honest).
    const rec = input.taskRecord ?? await this.opts.taskStore.get(input.taskId);
    // Idempotency: if record already completed/cancelled for this run, don't duplicate.
    if (rec && (rec.status === "completed" || rec.status === "cancelled") && rec.runId === input.runId) {
      const handle: RunHandle = { runId: input.runId, taskId: input.taskId, tenant: input.tenant, runtime: this.name, status: rec.status as any };
      this.runs.set(input.runId, { handle, manifest: (rec.manifest as RoleManifest) ?? ({ worker: "unknown", version: "0.0.0", runtimeAdapter: this.name } as unknown as RoleManifest), spentUsd: 0, turns: 0 });
      this.log.set(input.runId, this.log.get(input.runId) ?? []);
      return handle;
    }
    const manifest = (rec?.manifest as RoleManifest) ?? ({ worker: "unknown", version: "0.0.0", runtimeAdapter: this.name } as unknown as RoleManifest);
    const handle: RunHandle = { runId: input.runId, taskId: input.taskId, tenant: input.tenant, runtime: this.name, status: "running" };
    this.runs.set(input.runId, { handle, manifest, spentUsd: 0, turns: 0, input: rec?.input, budgetLimitUsd: rec?.budgetLimitUsd as number | undefined });
    this.log.set(input.runId, []); this.push(input.runId, { kind: "woken", detail: { resumedFromRecord: true } });
    if (this.opts.execute) { const st=this.runs.get(input.runId)!; const r = await this.opts.execute({ ...input, resumed: true }, st); st.handle = { ...st.handle, status: r.ok ? "completed" : "failed" }; this.push(input.runId, { kind: r.ok ? "completed" : "failed" }); await this.opts.taskStore.put(input.taskId, { ...(await this.opts.taskStore.get(input.taskId) ?? {}), status: st.handle.status, runId: input.runId, updatedAt: this.now() }); }
    else { const st=this.runs.get(input.runId)!; st.handle = { ...st.handle, status: "completed" }; this.push(input.runId, { kind: "completed" }); await this.opts.taskStore.put(input.taskId, { ...(await this.opts.taskStore.get(input.taskId) ?? {}), status: "completed", runId: input.runId, updatedAt: this.now() }); }
    return { ...this.runs.get(input.runId)!.handle };
  }
  async cancel(runId: string, reason: string): Promise<RunHandle> {
    const st = this.runs.get(runId); if (!st) throw new Error(`unknown run ${runId}`);
    st.handle = { ...st.handle, status: "cancelled" }; this.push(runId, { kind: "cancelled", detail: { reason } }); return { ...st.handle };
  }
  async status(runId: string): Promise<RunHandle | null> { const st = this.runs.get(runId); return st ? { ...st.handle } : null; }
  async events(runId: string): Promise<readonly RuntimeEvent[]> { return [...(this.log.get(runId) ?? [])]; }
}

