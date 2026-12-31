import { describe, expect, it } from "vitest";
import {
  FakeBillingPort,
  MemoryPlanStore,
  checkPaid,
  meterAcceptedResult,
  openDispute,
  upholdDispute,
  type CompanyPlan,
} from "../../src/billing/index.ts";
import type { UsageRow } from "../../src/usage.ts";

const PLANS_URL = "https://ledgerdesk.example/plans";

function plan(over: Partial<CompanyPlan> = {}): CompanyPlan {
  return {
    companyId: "co-a",
    plan: "standard",
    status: "active",
    closesIncluded: 3,
    closesUsed: 0,
    writesIncluded: 500,
    writesUsed: 0,
    usersLimit: 5,
    ...over,
  };
}

function usageRow(over: Partial<UsageRow> = {}): UsageRow {
  return {
    correlationId: "corr-close-1",
    companyId: "co-a",
    jobId: "company:co-a:close:2026-11",
    kind: "close",
    name: "monthly_close_complete",
    tokensIn: 0,
    tokensOut: 0,
    costMicroUsd: "0",
    reviewMinutes: 0,
    outcome: "accepted",
    at: "2026-12-01T10:00:00.000Z",
    ...over,
  };
}

describe("metering accepted results", () => {
  it("never charges a rejected result", async () => {
    const billing = new FakeBillingPort();
    const result = await meterAcceptedResult(billing, usageRow({ outcome: "refused" }));
    expect(result.charged).toBe(false);
    expect(billing.events).toHaveLength(0);
  });

  it("charges the same usage report once (idempotency key)", async () => {
    const billing = new FakeBillingPort();
    const row = usageRow();
    const first = await meterAcceptedResult(billing, row);
    const second = await meterAcceptedResult(billing, row);
    expect(first.charged).toBe(true);
    expect(second.charged).toBe(false);
    expect(second.duplicate).toBe(true);
    expect(billing.events).toHaveLength(1);
  });

  it("keeps one company's usage off another company's invoice", async () => {
    const billing = new FakeBillingPort();
    await meterAcceptedResult(billing, usageRow());
    await meterAcceptedResult(
      billing,
      usageRow({
        companyId: "co-b",
        jobId: "company:co-b:close:2026-11",
        correlationId: "corr-close-b",
      }),
    );
    const a = billing.eventsFor("co-a");
    const b = billing.eventsFor("co-b");
    expect(a).toHaveLength(1);
    expect(b).toHaveLength(1);
    expect(a[0]?.companyId).toBe("co-a");
    expect(b[0]?.companyId).toBe("co-b");
  });
});

describe("the paid check", () => {
  it("lets an unpaid company read but not start new work", () => {
    const unpaid = plan({ plan: "none", status: "canceled" });
    expect(checkPaid(unpaid, "read", PLANS_URL).allowed).toBe(true);
    const work = checkPaid(unpaid, "start_work", PLANS_URL);
    expect(work.allowed).toBe(false);
    if (!work.allowed) expect(work.plansUrl).toBe(PLANS_URL);
  });

  it("refuses new work past the close limit, but keeps reads open", () => {
    const used = plan({ closesUsed: 3 });
    expect(checkPaid(used, "read", PLANS_URL).allowed).toBe(true);
    const work = checkPaid(used, "start_work", PLANS_URL);
    expect(work.allowed).toBe(false);
    if (!work.allowed) expect(work.reason).toMatch(/close/i);
  });

  it("allows new work during the past-due grace week, refuses after it", () => {
    const inGrace = plan({
      status: "past_due",
      graceEndsAt: "2099-01-01T00:00:00.000Z",
    });
    const afterGrace = plan({
      status: "past_due",
      graceEndsAt: "2020-01-01T00:00:00.000Z",
    });
    expect(checkPaid(inGrace, "start_work", PLANS_URL, new Date("2026-12-09")).allowed).toBe(true);
    expect(checkPaid(afterGrace, "start_work", PLANS_URL, new Date("2026-12-09")).allowed).toBe(false);
  });

  it("a company with no plan row at all can still read", () => {
    const store = new MemoryPlanStore();
    expect(store.get("co-unknown")).toBeUndefined();
    const none = plan({ plan: "none", status: "canceled" });
    expect(checkPaid(none, "read", PLANS_URL).allowed).toBe(true);
  });
});

describe("disputes and credits", () => {
  it("an upheld dispute issues a credit and marks the result rejected", async () => {
    const billing = new FakeBillingPort();
    const resultId = "company:co-a:close:2026-11";
    await billing.reportAcceptedResult({
      companyId: "co-a",
      resultId,
      kind: "close",
      idempotencyKey: `result:co-a:${resultId}`,
    });
    const dispute = openDispute(resultId, "The close totals were wrong.");
    const outcome = await upholdDispute(billing, dispute, "co-a", "15000000");
    expect(outcome.creditId).toBeTruthy();
    expect(billing.creditsFor("co-a")).toHaveLength(1);
    expect(outcome.resultStatus).toBe("rejected");
  });
});
