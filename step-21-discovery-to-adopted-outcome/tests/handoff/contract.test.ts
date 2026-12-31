import { describe, expect, it } from "vitest";
import { Handoff, HandoffRefusal, HandoffResult, parseHandoff } from "../../src/contracts/handoff";

const tenant = { orgId: "org:sunrise-bakery", service: "bills-worker", requestId: "req-1", caseId: "case-1" };
const base = {
  version: "handoff.v1" as const,
  handoffId: "h-1",
  tenant,
  fromWorker: "bills-worker",
  toWorker: "close-worker",
  kind: "close.update_from_bills" as const,
  taskId: "task-1",
  recordRevision: "rev-1",
  input: { billId: "MF-2291", action: "moved_out_of_run" },
  expectedResult: "close_checklist_updated",
  deadlineAt: "2027-03-03T09:00:00+05:00",
  hopCount: 0,
  maxHops: 3,
  traceparent: "00-abc-def-01",
  sentAt: "2027-03-03T08:30:00+05:00",
};

describe("handoff contract", () => {
  it("accepts a valid handoff", () => {
    expect(Handoff.parse(base).handoffId).toBe("h-1");
  });
  it("rejects missing id/envelope/deadline/traceparent", () => {
    for (const key of ["handoffId","tenant","deadlineAt","traceparent","recordRevision"] as const) {
      const bad: any = { ...base }; delete bad[key];
      expect(parseHandoff(bad).success).toBe(false);
    }
  });
  it("rejects wrong version", () => {
    expect(parseHandoff({ ...base, version: "handoff.v0" }).success).toBe(false);
  });
  it("accepts typed result and refusal", () => {
    const result = HandoffResult.parse({
      version: "handoff.v1", handoffId: "h-1", tenant, fromWorker:"bills-worker", toWorker:"close-worker",
      taskId:"task-1", status:"completed", result:{ updated:true }, traceparent:"00-abc-def-01", completedAt:"2027-03-03T08:31:00+05:00"
    });
    expect(result.status).toBe("completed");
    const refusal = HandoffRefusal.parse({
      version:"handoff.v1", handoffId:"h-1", tenant, fromWorker:"bills-worker", toWorker:"close-worker",
      taskId:"task-1", status:"refused", reason:"stale_revision", currentRevision:"rev-2", traceparent:"00-abc-def-01", refusedAt:"2027-03-03T08:31:00+05:00"
    });
    expect(refusal.reason).toBe("stale_revision");
  });
});
