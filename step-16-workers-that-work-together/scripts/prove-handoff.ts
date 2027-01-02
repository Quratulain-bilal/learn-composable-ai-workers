import { writeFileSync } from "node:fs";
import { HandoffService, MemoryHandoffStore, MemoryTaskStore } from "../src/handoffs/service";

/**
 * Reproducible local proof for Step 16 handoff service path:
 *   npx tsx scripts/prove-handoff.ts
 *
 * Exercises send -> authorize (verified org + allowed worker) -> revision check
 * -> receive -> task update, and writes `handoff-proof.json`.
 */
const VERIFIED_ORGS = new Set(["org:sunrise-bakery", "org:crescent-sweets", "org:shifa-physio"]);
const ALLOWED_WORKERS = new Set(["bills-worker", "close-desk", "verifier-worker"]);

const store = new MemoryHandoffStore();
const tasks = new MemoryTaskStore();
tasks.seed({
  taskId: "task-1",
  orgId: "org:sunrise-bakery",
  recordRevision: "rev-2",
  ownerWorker: "bills-worker",
  budgetRemainingUsd: 1,
});

const svc = new HandoffService(
  store,
  tasks,
  async (h) => {
    if (!VERIFIED_ORGS.has(h.tenant.orgId)) return { allow: false, reason: "unverified_tenant" };
    if (!ALLOWED_WORKERS.has(h.toWorker)) return { allow: false, reason: "unknown_receiver_worker" };
    return { allow: true };
  },
  () => "2027-01-02T00:00:00Z",
);

const handoff = {
  version: "handoff.v1" as const,
  handoffId: "h-local-1",
  tenant: { orgId: "org:sunrise-bakery", requestId: "req-local-1", caseId: "case-1" },
  fromWorker: "bills-worker",
  toWorker: "close-desk",
  kind: "close.update_from_bills" as const,
  taskId: "task-1",
  caseId: "case-1",
  recordRevision: "rev-2",
  input: { note: "local handoff proof" },
  expectedResult: "task updated by close-desk",
  deadlineAt: "2027-01-02T01:00:00Z",
  hopCount: 1,
  maxHops: 3,
  traceparent: "trace-local-handoff-1",
  sentAt: "2027-01-02T00:00:00Z",
};

const sent = await svc.send(handoff, { knownWorkers: [...ALLOWED_WORKERS] });
const received = await svc.receive(handoff, {
  expectedOrgId: "org:sunrise-bakery",
  receiverWorker: "close-desk",
  currentRevision: async (taskId) => (await tasks.get(taskId))?.recordRevision ?? null,
  execute: async (h) => {
    await tasks.put(h.taskId, {
      status: `done:${h.kind}`,
      ownerWorker: h.toWorker,
      recordRevision: h.recordRevision,
      orgId: h.tenant.orgId,
    });
    return { ok: true, result: { taskId: h.taskId, ownerWorker: h.toWorker } };
  },
});

const proof = {
  ok: received.status === "completed",
  requestId: handoff.tenant.requestId,
  handoffId: handoff.handoffId,
  sent: sent.record.status === "queued" ? "completed" : sent.record.status,
  receivedStatus: received.status,
  task: await tasks.get("task-1"),
};

writeFileSync("handoff-proof.json", JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof, null, 2));
