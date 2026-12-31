import { describe, expect, it } from "vitest";
import { HandoffService, MemoryHandoffStore, MemoryTaskStore } from "../../src/handoffs/service";

const tenant = { orgId: "org:sunrise-bakery", service: "bills-worker", requestId: "req-1", caseId: "case-1" };
const handoff = {
  version: "handoff.v1" as const, handoffId: "h-1", tenant,
  fromWorker: "bills-worker", toWorker: "close-worker", kind: "close.update_from_bills" as const,
  taskId: "task-1", recordRevision: "rev-1", input: { billId: "MF-2291" }, expectedResult: "close_checklist_updated",
  deadlineAt: "2027-03-03T09:00:00+05:00", hopCount: 0, maxHops: 3, traceparent: "00-abc-def-01", sentAt: "2027-03-03T08:30:00+05:00",
};

function mk(opts?: { allow?: boolean; revision?: string; budget?: number; stopped?: string[] }) {
  const store = new MemoryHandoffStore();
  const tasks = new MemoryTaskStore();
  tasks.seed({ taskId: "task-1", orgId: "org:sunrise-bakery", recordRevision: opts?.revision ?? "rev-1", ownerWorker: "bills-worker", budgetRemainingUsd: opts?.budget ?? 10 });
  const svc = new HandoffService(store, tasks, async () => ({ allow: opts?.allow ?? true }));
  return { store, tasks, svc, stopped: opts?.stopped ?? [] };
}

describe("handoff service", () => {
  it("duplicate delivery produces one action/result", async () => {
    const { svc, store } = mk();
    await svc.send(handoff, { knownWorkers: ["bills-worker","close-worker"] });
    let actions = 0;
    const exec = async () => { actions++; return { ok: true, result: { updated: true } }; };
    const r1 = await svc.receive(handoff, { expectedOrgId: "org:sunrise-bakery", receiverWorker: "close-worker", currentRevision: async () => "rev-1", execute: exec });
    const r2 = await svc.receive(handoff, { expectedOrgId: "org:sunrise-bakery", receiverWorker: "close-worker", currentRevision: async () => "rev-1", execute: exec });
    expect(r1.status).toBe("completed");
    expect(r2.status).toBe("completed");
    expect(actions).toBe(1);
    expect((await store.get("h-1"))?.status).toBe("completed");
  });

  it("refuses unauthorized handoff (authority never travels)", async () => {
    const { svc } = mk({ allow: false });
    await svc.send(handoff, { knownWorkers: ["bills-worker","close-worker"] });
    const r = await svc.receive(handoff, { expectedOrgId: "org:sunrise-bakery", receiverWorker: "close-worker", currentRevision: async () => "rev-1", execute: async () => { throw new Error("should not run"); } });
    expect(r.status).toBe("refused");
    expect((r.outcome as any).reason).toBe("unauthorized");
  });

  it("refuses cross-tenant handoff", async () => {
    const { svc } = mk();
    await svc.send(handoff, { knownWorkers: ["bills-worker","close-worker"] });
    const r = await svc.receive(handoff, { expectedOrgId: "org:other-co", receiverWorker: "close-worker", currentRevision: async () => "rev-1", execute: async () => ({ ok: true }) });
    expect(r.status).toBe("refused");
    expect((r.outcome as any).reason).toBe("cross_tenant");
  });

  it("refuses stale revision", async () => {
    const { svc } = mk();
    await svc.send(handoff, { knownWorkers: ["bills-worker","close-worker"] });
    const r = await svc.receive(handoff, { expectedOrgId: "org:sunrise-bakery", receiverWorker: "close-worker", currentRevision: async () => "rev-2", execute: async () => ({ ok: true }) });
    expect(r.status).toBe("refused");
    expect((r.outcome as any).reason).toBe("stale_revision");
    expect((r.outcome as any).currentRevision).toBe("rev-2");
  });

  it("refuses unknown/stopped worker and hop limit", async () => {
    const { svc } = mk();
    const r1 = await svc.send({ ...handoff, handoffId: "h-u", toWorker: "ghost" }, { knownWorkers: ["bills-worker","close-worker"] });
    expect((r1.refusal as any).reason).toBe("unknown_worker");
    const r2 = await svc.send({ ...handoff, handoffId: "h-s" }, { knownWorkers: ["bills-worker","close-worker"], stoppedWorkers: ["close-worker"] });
    expect((r2.refusal as any).reason).toBe("stopped_worker");
    const r3 = await svc.send({ ...handoff, handoffId: "h-hop", hopCount: 3 }, { knownWorkers: ["bills-worker","close-worker"] });
    expect((r3.refusal as any).reason).toBe("hop_limit");
  });

  it("dead-letters after repeated failures", async () => {
    const { svc } = mk();
    await svc.send(handoff, { knownWorkers: ["bills-worker","close-worker"] });
    let r: any;
    for (let i=0;i<3;i++) {
      try { r = await svc.receive(handoff, { expectedOrgId:"org:sunrise-bakery", receiverWorker:"close-worker", currentRevision: async ()=>"rev-1", execute: async () => { throw new Error("boom"); }, deadLetterAfter: 3 }); } catch {}
    }
    r = await svc.receive(handoff, { expectedOrgId:"org:sunrise-bakery", receiverWorker:"close-worker", currentRevision: async ()=>"rev-1", execute: async () => { throw new Error("boom"); }, deadLetterAfter: 3 });
    expect(r.status).toBe("dead_lettered");
  });
});
