import { HandoffService, MemoryHandoffStore, MemoryTaskStore } from "../src/handoffs/service";

const store = new MemoryHandoffStore();
const tasks = new MemoryTaskStore();
await tasks.seed({ taskId:"task-mf2291", orgId:"org:sunrise-bakery", recordRevision:"rev-1", ownerWorker:"bills-worker", budgetRemainingUsd: 1 });

const VERIFIED_ORGS = new Set(["org:sunrise-bakery", "org:crescent-sweets", "org:shifa-physio"]);
const ALLOWED_WORKERS = new Set(["bills-worker", "close-desk", "verifier-worker"]);
const svc = new HandoffService(
  store,
  tasks,
  async (h) => {
    if (!VERIFIED_ORGS.has(h.tenant.orgId)) return { allow: false, reason: "unverified_tenant" };
    if (!ALLOWED_WORKERS.has(h.toWorker)) return { allow: false, reason: "unknown_receiver_worker" };
    return { allow: true };
  },
  () => "2027-03-03T10:30:05Z",
);
const handoff = {
  version:"handoff.v1" as const,
  handoffId:"h-mf2291-001",
  tenant:{ orgId:"org:sunrise-bakery", requestId:"req-handoff-001", caseId:"case-mf2291" },
  fromWorker:"bills-worker",
  toWorker:"close-desk",
  kind:"close.update_from_bills" as const,
  taskId:"task-mf2291",
  caseId:"case-mf2291",
  recordRevision:"rev-1",
  input:{ note:"review MF-2291 close checklist" },
  expectedResult:"close checklist updated",
  deadlineAt:"2027-03-03T10:35:00Z",
  hopCount:1,
  maxHops:3,
  traceparent:"trace-handoff-mf-2291",
  sentAt:"2027-03-03T10:30:00Z",
};

const sent = await svc.send(handoff, { knownWorkers:["bills-worker","close-desk"] });
const received = await svc.receive(handoff, {
  expectedOrgId:"org:sunrise-bakery",
  receiverWorker:"close-desk",
  currentRevision: async () => "rev-1",
  execute: async (h:any) => {
    await tasks.put(h.taskId, { status:`handoff:${h.toWorker}:completed`, ownerWorker:h.toWorker, recordRevision:h.recordRevision, orgId:h.tenant.orgId });
    return { ok:true, result:{ checklist_updated:true, taskId:h.taskId, toWorker:h.toWorker } };
  },
});
console.log(JSON.stringify({ traceparent: handoff.traceparent, sent: sent.record.status, received: received.status, task: await tasks.get("task-mf2291"), handoff: await store.get("h-mf2291-001") }, null, 2));
