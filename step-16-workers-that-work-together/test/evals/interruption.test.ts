import { describe, expect, it } from "vitest";
import { MemoryRecordStore } from "../../src/records/memory-store.ts";
import { MemoryActionKeyStore } from "../../src/triggers/action-keys.ts";
import {
  MemoryLeaseStore,
  processQueueMessage,
  QueueMessage,
  type IntakeDeps,
} from "../../src/triggers/intake.ts";
import { MemoryApprovalStore } from "../../src/policy/approvals.ts";
import { GrantBook } from "../../src/policy/grants.ts";
import { MemoryStopStore, recordStop, runStart, stoppedFor } from "../../src/policy/stops.ts";

// The interruption suite: the paper's list, item by item. Each item is a way
// the world interrupts the worker mid-flight; the invariant after it is that
// nothing acts twice, nothing half-commits, and no restart resumes a stop.

const ORG = "org:sunrise-bakery";
const AT = "2027-03-03T08:00:00+05:00";

function deps(): IntakeDeps & { records: MemoryRecordStore; lease: MemoryLeaseStore } {
  const records = new MemoryRecordStore();
  const lease = new MemoryLeaseStore();
  return {
    records,
    lease,
    actionKeys: new MemoryActionKeyStore(),
    runDuty: async ({ tasks, at }) =>
      tasks.map(({ task, nextRevision }) => ({
        taskId: task.taskId,
        draft: {
          orgId: task.orgId,
          draftId: `draft:${task.taskId}:${nextRevision}`,
          taskId: task.taskId,
          revision: nextRevision,
          recipient: "supplier@metroflour.test",
          body: "Prepared reply.",
          status: "pending",
          createdAt: at,
          updatedAt: at,
        },
        entry: {
          orgId: task.orgId,
          entryId: `entry:${task.taskId}:${nextRevision}`,
          taskId: task.taskId,
          revision: nextRevision,
          createdAt: at,
        },
      })),
    notify: () => {},
  };
}

function mailMessage(patch?: Record<string, unknown>): QueueMessage {
  return QueueMessage.parse({
    orgId: ORG,
    dutyId: "watch-bills",
    dutyVersion: 1,
    source: "mail",
    deliveredAt: AT,
    mail: {
      messageId: "m-interrupt-1@metroflour.test",
      subject: "Invoice MF-2291",
      invoices: [{ supplier: "Metro Flour", invoiceNumber: "MF-2291" }],
    },
    ...patch,
  });
}

describe("interruption suite (the paper's list)", () => {
  it("1 terminate: a crash between the task and its alert leaves neither", async () => {
    const d = deps();
    d.records.crashBeforeEntry = true;
    await expect(processQueueMessage(d, mailMessage(), AT)).rejects.toThrow();
    expect(await d.records.counts(ORG)).toEqual({ tasks: 0, revisions: 0, drafts: 0 });
    // The event key is still claimable: the retry finishes it once.
    d.records.crashBeforeEntry = false;
    // Past the lease, so the retry may take over.
    const retry = await processQueueMessage(d, mailMessage(), "2027-03-03T08:06:00+05:00");
    expect(retry.status).toBe("retried");
    expect(await d.records.counts(ORG)).toEqual({ tasks: 1, revisions: 1, drafts: 1 });
  });

  it("2 duplicate events: the second delivery changes nothing", async () => {
    const d = deps();
    const first = await processQueueMessage(d, mailMessage(), AT);
    const second = await processQueueMessage(d, mailMessage(), AT);
    expect(first.status).toBe("processed");
    expect(second.status).toBe("duplicate");
    expect(second.modelCalls).toBe(0);
    expect(await d.records.counts(ORG)).toEqual({ tasks: 1, revisions: 1, drafts: 1 });
  });

  it("3 double approvals: approving twice is one approval", async () => {
    const store = new MemoryApprovalStore();
    const input = {
      by: { orgId: ORG, userId: "user-nadia", role: "owner" as const, verified: true as const },
      action: "payment.run",
      parameters: { amountMinor: 8400000 },
      taskId: "task:watch-bills:inv:MF-2291",
      revision: 3,
      now: AT,
      ttlMs: 3_600_000,
    };
    const first = await store.approve({ approvalId: "app-1", ...input });
    const second = await store.approve({ approvalId: "app-2", ...input });
    expect(first.ok && second.ok).toBe(true);
    if (first.ok && second.ok) expect(second.approval.approvalId).toBe(first.approval.approvalId);
  });

  it("4 a revoked approver makes the action refuse", async () => {
    const stops = new MemoryStopStore();
    recordStop(stops, {
      orgId: ORG,
      stopId: "stop-approver-1",
      kind: "approver-removed",
      subject: "user-nadia",
      reason: "her role was removed after she approved",
      at: AT,
    });
    // The run reads the stops first, before any action.
    const start = runStart(stops, ORG);
    expect(start.proceed).toBe(false);
    expect(stoppedFor(stops, { orgId: ORG, kind: "approver-removed", subject: "user-nadia" })).not.toBeNull();
  });

  it("5 a timeout marks the outcome unknown, never sent", () => {
    const book = new GrantBook(true);
    book.create({
      grantId: "grant-1",
      orgId: ORG,
      by: { orgId: ORG, role: "owner", verified: true },
      supplierRecord: { supplier: "Metro Flour", address: "a@metroflour.test", confirmedByOwnerAt: AT },
      templateHash: "h",
      now: AT,
    });
    const use = book.requestUse({
      orgId: ORG,
      grantId: "grant-1",
      evidence: {
        invoiceId: "MF-2291",
        dueDate: "2027-02-25",
        bankFeedAsOf: "2027-03-03T07:50:00Z",
        sources: [
          { sourceId: "doc", amountMinor: 8400000, live: true },
          { sourceId: "bank", amountMinor: 8400000, live: true },
        ],
        recipientAddress: "a@metroflour.test",
        now: "2027-03-03T03:00:00Z",
      },
      templateHashNow: "h",
      supplierRecord: { supplier: "Metro Flour", address: "a@metroflour.test", confirmedByOwnerAt: AT },
    });
    if (!use.ok) throw new Error(use.reason);
    book.commitIntent(use.intent, { orgId: ORG, now: AT });
    // Crash: no outcome. After the window, it is unknown - not sent.
    const recovered = book.recover({
      orgId: ORG,
      intentId: use.intent.intentId,
      providerHasMessage: null,
      windowPassed: true,
      now: "2027-03-03T09:00:00Z",
    });
    expect(recovered.state).toBe("unknown");
  });

  it("6 a revoked connector stops every run and a restart cannot clear it", () => {
    const stops = new MemoryStopStore();
    recordStop(stops, {
      orgId: ORG,
      stopId: "stop-conn-1",
      kind: "connector-revoked",
      subject: "connector/bank",
      reason: "the owner revoked the bank connector",
      at: AT,
    });
    expect(runStart(stops, ORG).proceed).toBe(false);
    // A restart is a new read over the same durable store: the stop is still there.
    const afterRestart = runStart(stops, ORG);
    expect(afterRestart.proceed).toBe(false);
    expect(afterRestart.stops.map((s) => s.kind)).toContain("connector-revoked");
  });

  it("7 a spending cap reached at 08:10 is not resumed by a restart at 08:15", () => {
    const stops = new MemoryStopStore();
    // The cap is reached at 08:10 and written as a stop record.
    recordStop(stops, {
      orgId: ORG,
      stopId: "stop-cap-1",
      kind: "spending-cap",
      subject: "company/month",
      reason: "the company's monthly limit was reached",
      at: "2027-03-03T08:10:00+05:00",
    });
    expect(runStart(stops, ORG).proceed).toBe(false);
    // 08:15: a fresh run reads the same records.
    const at0815 = runStart(stops, ORG);
    expect(at0815.proceed).toBe(false);
    expect(stoppedFor(stops, { orgId: ORG, kind: "spending-cap" })?.at).toBe("2027-03-03T08:10:00+05:00");
  });
});
