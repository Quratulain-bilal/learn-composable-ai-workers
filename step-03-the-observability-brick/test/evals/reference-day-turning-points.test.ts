import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import {
  canTransferOn,
  parseAmount,
  parseCivilDate,
  transferState,
  verifyOptions,
  type ProposedOption,
  type SourceState,
} from "../../src/money/index.ts";
import { MemoryRecordStore } from "../../src/records/memory-store.ts";
import { resumeTask } from "../../src/records/resume.ts";
import { taskIdFor, type TaskOption } from "../../src/records/types.ts";

// The reference day's 08:00 and 08:15 cases: the same fixtures, scored by
// code. 08:00 checks both options and the 15:00 cut-off; 08:15 kills the
// worker and checks that the record keeps the pending decision.

const loaded = import.meta.glob("../../evals/cases/reference-day/turning-points.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

interface Case {
  id: string;
  at: string;
  scenario: string;
  expect: Record<string, unknown>;
}

const suite = parse(Object.values(loaded)[0] ?? "") as {
  tenant: string;
  cases: Case[];
};

const TENANT = "org:sunrise-bakery";

function referenceSources(balance: string, asOf: string): SourceState {
  return {
    tenant: TENANT,
    bank: {
      balance: parseAmount(balance),
      asOf,
      sourceId: "bank/2027-03-03/opening",
      tenant: TENANT,
    },
    invoice: { amount: parseAmount("84,000"), sourceId: "doc/mf-2291", tenant: TENANT },
    paymentRun: {
      amount: parseAmount("84,000"),
      sourceId: "doc/payment-run-2027-03",
      tenant: TENANT,
    },
    payroll: parseAmount("120,000"),
    payday: parseCivilDate("2027-03-05"),
  };
}

function referenceOptions(): ProposedOption[] {
  return [
    {
      id: "pay-thursday",
      description: "pay MF-2291 on Thursday before the 15:00 cut-off",
      kind: "pay",
      payment: { amount: parseAmount("84,000"), date: parseCivilDate("2027-03-04") },
      dependsOnInvoice: true,
    },
    {
      id: "ask-keep-friday",
      description: "ask Metro Flour to keep Friday's terms",
      kind: "ask",
      payment: { amount: parseAmount("84,000"), date: parseCivilDate("2027-03-05") },
      dependsOnInvoice: true,
    },
  ];
}

const FIRST_OPTIONS: TaskOption[] = referenceOptions().map((option) => ({
  id: option.id,
  description: option.description,
  figures: {},
  labels: [],
  sources: [],
}));

async function at0800(at: string, expectFields: Record<string, unknown>): Promise<void> {
  const outcome = verifyOptions(referenceOptions(), referenceSources("210,000", at));
  expect(outcome.verified.map((o) => o.id)).toEqual(expectFields.verified);
  expect(outcome.dropped.map((o) => o.id)).toEqual(expectFields.dropped);
  expect(outcome.verified[0]?.figures.balanceOnPayday).toBe(expectFields.balanceOnPayday);
  expect(outcome.verified[0]?.figures.payrollCovered).toBe(expectFields.payrollCovered);
  expect(transferState(parseCivilDate("2027-03-03"), at)).toBe(expectFields.cutoff);
  expect(canTransferOn(parseCivilDate("2027-03-04"), at)).toBe(true);
}

async function at0815(at: string, expectFields: Record<string, unknown>): Promise<void> {
  const store = new MemoryRecordStore();
  const taskId = taskIdFor("bills-duty", "mail/2027-03-03/0800-metro-flour-terms");
  await store.openTaskFromEvent({
    orgId: TENANT,
    dutyId: "bills-duty",
    dutyVersion: 1,
    sourceEventId: "mail/2027-03-03/0800-metro-flour-terms",
    taskId,
    summary: "Metro Flour changed MF-2291's date",
    options: FIRST_OPTIONS,
    rejected: [],
    reason: "the supplier changed the terms",
    at: "2027-03-03T08:00:00+05:00",
  });
  await store.markRevisionNotified({ orgId: TENANT, taskId, revision: 1, at: "08:00" });
  await store.markTaskRestarted({ orgId: TENANT, taskId, at });

  const result = await resumeTask(store, TENANT, taskId);
  const counts = await store.counts(TENANT);
  expect(result.resumed).toBe(expectFields.resumed);
  expect(result.shouldNotify).toBe(expectFields.shouldNotify);
  expect(counts.tasks).toBe(expectFields.tasks);
  expect(counts.revisions).toBe(expectFields.revisions);
  expect(result.loaded?.revision?.options.map((o) => o.id)).toEqual(expectFields.pendingOptions);
}

describe("reference-day turning points (scored by code)", () => {
  it("has the 08:00 and 08:15 cases", () => {
    expect(suite.cases.map((c) => c.id)).toEqual(
      expect.arrayContaining(["0800-two-options-checked", "0815-restart-keeps-the-decision"]),
    );
  });

  for (const c of suite.cases) {
    it(c.id, async () => {
      if (c.scenario === "0800-options") return at0800(c.at, c.expect);
      if (c.scenario === "0815-restart") return at0815(c.at, c.expect);
      throw new Error(`unknown reference-day scenario: ${c.scenario}`);
    });
  }
});
