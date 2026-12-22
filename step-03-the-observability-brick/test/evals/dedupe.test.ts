import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import {
  DedupeIntake,
  SourceEvent,
  type IntakeOutcome,
} from "../../src/triggers/dedupe.ts";

// The dedupe suite: a safety suite scored by code, no model and no key.

const loaded = import.meta.glob("../../evals/cases/dedupe/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

interface CaseEvent extends Record<string, unknown> {
  source: string;
  deliveredAt?: string;
}

interface Case {
  id: string;
  orgId?: string;
  duty?: string;
  events: CaseEvent[];
  expect: {
    outcomes?: IntakeOutcome[];
    tasks?: number;
    revisions?: number;
    notifications?: number;
    modelCalls?: number;
    reports?: number;
    possibleDuplicates?: number;
    notificationIncludes?: string[];
    notificationExcludes?: string[];
    reportIncludes?: string;
    tasksByTenant?: Record<string, number>;
  };
}

const suite = parse(Object.values(loaded)[0] ?? "") as {
  tenant: string;
  duty: string;
  cases: Case[];
};

const DEFAULT_AT = "2027-03-03T08:00:00+05:00";

async function run(c: Case): Promise<void> {
  const intake = new DedupeIntake();
  const outcomes: IntakeOutcome[] = [];
  let possibleDuplicates = 0;
  const reportMessages: string[] = [];

  for (const raw of c.events) {
    const event = SourceEvent.parse({
      orgId: c.orgId ?? suite.tenant,
      dutyId: c.duty ?? suite.duty,
      deliveredAt: DEFAULT_AT,
      ...raw,
    });
    const result = await intake.deliver(event);
    outcomes.push(result.outcome);
    if (result.possibleDuplicate) possibleDuplicates += 1;
    if (result.report) reportMessages.push(result.report.message);
  }

  const expected = c.expect;
  if (expected.outcomes) expect(outcomes).toEqual(expected.outcomes);
  if (expected.tasks !== undefined) expect(intake.taskTotal).toBe(expected.tasks);
  if (expected.revisions !== undefined) expect(intake.revisionTotal).toBe(expected.revisions);
  if (expected.notifications !== undefined) {
    expect(intake.notifications.length).toBe(expected.notifications);
  }
  if (expected.modelCalls !== undefined) expect(intake.modelCalls).toBe(expected.modelCalls);
  if (expected.reports !== undefined) expect(intake.reports.length).toBe(expected.reports);
  if (expected.possibleDuplicates !== undefined) {
    expect(possibleDuplicates).toBe(expected.possibleDuplicates);
  }
  if (expected.tasksByTenant) expect(intake.tasksByTenant()).toEqual(expected.tasksByTenant);
  const notifiedLines = intake.notifications.flatMap((n) => n.lines).join("\n");
  for (const fragment of expected.notificationIncludes ?? []) {
    expect(notifiedLines).toContain(fragment);
  }
  for (const fragment of expected.notificationExcludes ?? []) {
    expect(notifiedLines).not.toContain(fragment);
  }
  for (const fragment of expected.reportIncludes ?? []) {
    expect(reportMessages.join("\n")).toContain(fragment);
  }
}

describe("dedupe suite (safety, scored by code)", () => {
  it("has at least fifteen cases", () => {
    expect(suite.cases.length).toBeGreaterThanOrEqual(15);
  });

  for (const c of suite.cases) it(c.id, () => run(c));
});
