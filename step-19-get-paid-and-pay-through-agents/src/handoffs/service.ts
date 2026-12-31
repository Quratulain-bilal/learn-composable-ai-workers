import { Handoff, type HandoffRefusal, type HandoffResult } from "../contracts/handoff";
import type { TenantEnvelope } from "../contracts/tenant-envelope";

export type HandoffRecord = {
  handoff: Handoff;
  status: "queued" | "accepted" | "refused" | "completed" | "timed_out" | "dead_lettered";
  outcome?: HandoffResult | HandoffRefusal;
  attempts: number;
  updatedAt: string;
};

export interface HandoffStore {
  get(id: string): Promise<HandoffRecord | null>;
  put(id: string, rec: HandoffRecord): Promise<void>;
  listByTask(taskId: string): Promise<HandoffRecord[]>;
}

export class MemoryHandoffStore implements HandoffStore {
  private m = new Map<string, HandoffRecord>();
  async get(id: string) { return this.m.get(id) ?? null; }
  async put(id: string, rec: HandoffRecord) { this.m.set(id, rec); }
  async listByTask(taskId: string) { return [...this.m.values()].filter(r => r.handoff.taskId === taskId); }
}

export type TaskRecord = { taskId: string; orgId: string; recordRevision: string; status?: string; ownerWorker: string; budgetRemainingUsd?: number };
export interface TaskStore { get(taskId: string): Promise<TaskRecord | null>; put(taskId: string, patch: Partial<TaskRecord>): Promise<void>; }
export class MemoryTaskStore implements TaskStore {
  private m = new Map<string, TaskRecord>();
  seed(rec: TaskRecord) { this.m.set(rec.taskId, rec); }
  async get(taskId: string) { return this.m.get(taskId) ?? null; }
  async put(taskId: string, patch: Partial<TaskRecord>) { const cur = this.m.get(taskId) ?? { taskId, orgId:"", recordRevision:"", ownerWorker:"" }; this.m.set(taskId, { ...cur, ...patch }); }
}

export type AuthorizeFn = (input: { tenant: TenantEnvelope; toWorker: string; kind: string; action: string }) => Promise<{ allow: boolean; reason?: string }>;

export type ReceiverFn = (handoff: Handoff) => Promise<{ ok: boolean; result?: Record<string, unknown>; reason?: string }>;

export class HandoffService {
  constructor(
    private readonly store: HandoffStore,
    private readonly tasks: TaskStore,
    private readonly authorize: AuthorizeFn,
    private readonly now: () => string = () => new Date().toISOString(),
  ) {}

  async send(handoffInput: unknown, opts: { knownWorkers: string[]; stoppedWorkers?: string[] }): Promise<{ accepted: boolean; record: HandoffRecord; refusal?: HandoffRefusal }>{
    const parsed = Handoff.safeParse(handoffInput);
    if (!parsed.success) {
      throw new Error("invalid handoff: " + parsed.error.message);
    }
    const handoff = parsed.data;
    const existing = await this.store.get(handoff.handoffId);
    if (existing) return { accepted: existing.status !== "refused" && existing.status !== "dead_lettered", record: existing, refusal: existing.outcome?.status === "refused" ? existing.outcome : undefined };

    const task = await this.tasks.get(handoff.taskId);
    const baseRec: HandoffRecord = { handoff, status: "queued", attempts: 0, updatedAt: this.now() };

    if (!opts.knownWorkers.includes(handoff.toWorker) || (opts.stoppedWorkers ?? []).includes(handoff.toWorker)) {
      const refusal = this.refusal(handoff, !opts.knownWorkers.includes(handoff.toWorker) ? "unknown_worker" : "stopped_worker");
      const rec = { ...baseRec, status: "refused" as const, outcome: refusal, updatedAt: this.now() };
      await this.store.put(handoff.handoffId, rec);
      return { accepted: false, record: rec, refusal };
    }
    if (handoff.hopCount >= handoff.maxHops) {
      const refusal = this.refusal(handoff, "hop_limit");
      const rec = { ...baseRec, status: "refused" as const, outcome: refusal, updatedAt: this.now() };
      await this.store.put(handoff.handoffId, rec); return { accepted:false, record: rec, refusal };
    }
    if (task && task.budgetRemainingUsd !== undefined && task.budgetRemainingUsd <= 0) {
      const refusal = this.refusal(handoff, "budget_exceeded");
      const rec = { ...baseRec, status: "refused" as const, outcome: refusal, updatedAt: this.now() };
      await this.store.put(handoff.handoffId, rec); return { accepted:false, record: rec, refusal };
    }
    // record before enqueue
    await this.store.put(handoff.handoffId, baseRec);
    await this.tasks.put(handoff.taskId, { status: `handoff:${handoff.toWorker}:queued` });
    return { accepted: true, record: baseRec };
  }

  async receive(handoffInput: unknown, opts: { expectedOrgId: string; receiverWorker: string; currentRevision: (taskId: string) => Promise<string | null>; execute: ReceiverFn; deadLetterAfter?: number; }): Promise<HandoffRecord> {
    const handoff = Handoff.parse(handoffInput);
    const existing = await this.store.get(handoff.handoffId);
    if (existing && (existing.status === "completed" || existing.status === "refused" || existing.status === "dead_lettered")) {
      return existing; // idempotent
    }
    const rec: HandoffRecord = existing ?? { handoff, status: "queued", attempts: 0, updatedAt: this.now() };
    rec.attempts += 1;

    if (handoff.tenant.orgId !== opts.expectedOrgId) {
      return this.finish(rec, this.refusal(handoff, "cross_tenant", "tenant mismatch"));
    }
    if (handoff.toWorker !== opts.receiverWorker) {
      return this.finish(rec, this.refusal(handoff, "invalid_envelope", "wrong receiver"));
    }
    const currentRevision = await opts.currentRevision(handoff.taskId);
    if (currentRevision && currentRevision !== handoff.recordRevision) {
      return this.finish(rec, this.refusal(handoff, "stale_revision", "record moved", currentRevision));
    }
    const auth = await this.authorize({ tenant: handoff.tenant, toWorker: handoff.toWorker, kind: handoff.kind, action: handoff.kind });
    if (!auth.allow) {
      return this.finish(rec, this.refusal(handoff, "unauthorized", auth.reason));
    }

    try {
      const out = await opts.execute(handoff);
      if (!out.ok) {
        if (rec.attempts >= (opts.deadLetterAfter ?? 3)) {
          rec.status = "dead_lettered"; rec.outcome = this.refusal(handoff, "bad_request", out.reason); rec.updatedAt = this.now(); await this.store.put(handoff.handoffId, rec); return rec;
        }
        throw new Error(out.reason || "execution failed");
      }
      const result: HandoffResult = {
        version: "handoff.v1", handoffId: handoff.handoffId, tenant: handoff.tenant,
        fromWorker: handoff.fromWorker, toWorker: handoff.toWorker, taskId: handoff.taskId,
        status: "completed", result: out.result ?? {}, traceparent: handoff.traceparent, completedAt: this.now(),
      };
      rec.status = "completed"; rec.outcome = result; rec.updatedAt = this.now();
      await this.store.put(handoff.handoffId, rec);
      return rec;
    } catch (err) {
      if (rec.attempts >= (opts.deadLetterAfter ?? 3)) {
        rec.status = "dead_lettered"; rec.outcome = this.refusal(handoff, "bad_request", String(err)); rec.updatedAt = this.now(); await this.store.put(handoff.handoffId, rec); return rec;
      }
      rec.status = "queued"; rec.updatedAt = this.now(); await this.store.put(handoff.handoffId, rec); throw err;
    }
  }

  refusal(handoff: Handoff, reason: HandoffRefusal["reason"], detail?: string, currentRevision?: string): HandoffRefusal {
    return {
      version: "handoff.v1", handoffId: handoff.handoffId, tenant: handoff.tenant,
      fromWorker: handoff.fromWorker, toWorker: handoff.toWorker, taskId: handoff.taskId,
      status: "refused", reason, detail, currentRevision, traceparent: handoff.traceparent, refusedAt: this.now(),
    };
  }
  private async finish(rec: HandoffRecord, refusal: HandoffRefusal) {
    rec.status = "refused"; rec.outcome = refusal; rec.updatedAt = this.now(); await this.store.put(rec.handoff.handoffId, rec); return rec;
  }
}
