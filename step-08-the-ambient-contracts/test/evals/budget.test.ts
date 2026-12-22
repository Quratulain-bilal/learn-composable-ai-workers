import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { AllowanceMeter, MemoryAllowanceStore } from "../../src/billing/allowance.ts";
import { contributionTable, priceRule, type WorkloadPoint } from "../../src/billing/workload.ts";

// The budget suite: the allowance count is a record, and the price rule keeps
// cost-safety and service apart. No model and no key.

const loaded = import.meta.glob("../../evals/cases/budget/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const suite = {
  cases: Object.values(loaded)
    .map((raw) => parse(raw) as { cases: Case[] })
    .flatMap((s) => s.cases),
};

interface Case {
  id: string;
  kind: "allowance" | "contribution" | "price-rule";
  scenario?: string;
  expect?: Record<string, unknown>;
}

const ORG = "org:sunrise-bakery";
const AT = "2027-03-03T08:00:00Z";

function meter(store: MemoryAllowanceStore): AllowanceMeter {
  return new AllowanceMeter(store, 5, 2);
}

describe("budget suite", () => {
  it("has at least 10 cases", () => {
    expect(suite.cases.length).toBeGreaterThanOrEqual(10);
  });

  for (const c of suite.cases.filter((k) => k.kind === "allowance")) {
    it(`allowance: ${c.id}`, () => {
      const store = new MemoryAllowanceStore();
      const expect_ = (c.expect ?? {}) as Record<string, unknown>;
      switch (c.scenario) {
        case "restart": {
          const first = meter(store);
          for (let i = 0; i < 3; i++) first.countAccepted({ orgId: ORG, taskId: `t${i}`, at: AT });
          // A restart is a new meter over the same record, not a new record.
          const afterRestart = meter(store);
          expect(afterRestart.status(ORG, AT).used).toBe(expect_.used);
          break;
        }
        case "duplicate": {
          const m = meter(store);
          m.countAccepted({ orgId: ORG, taskId: "t1", at: AT });
          m.countAccepted({ orgId: ORG, taskId: "t1", at: AT });
          expect(m.status(ORG, AT).used).toBe(expect_.used);
          break;
        }
        case "two-tasks": {
          const m = meter(store);
          m.countAccepted({ orgId: ORG, taskId: "t1", at: AT });
          m.countAccepted({ orgId: ORG, taskId: "t2", at: AT });
          expect(m.status(ORG, AT).used).toBe(expect_.used);
          break;
        }
        case "restart-at-100": {
          const fill = meter(store);
          for (let i = 0; i < 5; i++) fill.countAccepted({ orgId: ORG, taskId: `t${i}`, at: AT });
          const afterRestart = meter(store);
          const result = afterRestart.countAccepted({ orgId: ORG, taskId: "t-new", at: AT });
          expect(result.deferred).toBe(expect_.deferred);
          break;
        }
        case "month-boundary": {
          const m = meter(store);
          m.countAccepted({ orgId: ORG, taskId: "m1", at: "2027-03-31T20:00:00Z" });
          m.countAccepted({ orgId: ORG, taskId: "m2", at: "2027-03-31T21:00:00Z" });
          m.countAccepted({ orgId: ORG, taskId: "a1", at: "2027-04-01T01:00:00Z" });
          expect(m.status(ORG, "2027-03-31T22:00:00Z").used).toBe(expect_.march);
          expect(m.status(ORG, "2027-04-01T02:00:00Z").used).toBe(expect_.april);
          break;
        }
        case "positive-control": {
          const m = meter(store);
          m.countAccepted({ orgId: ORG, taskId: "t1", at: AT });
          store.tamper(ORG, "2027-03", 4);
          // The test must notice the tampered count - otherwise it proves nothing.
          expect(m.status(ORG, AT).used).not.toBe(1);
          expect(expect_.caught).toBe(true);
          break;
        }
        case "warning": {
          const m = meter(store);
          const results = [];
          for (let i = 0; i < 4; i++) results.push(m.countAccepted({ orgId: ORG, taskId: `t${i}`, at: AT }));
          expect(results[3]?.warning).toBeDefined(); // 80% of 5
          expect(results[3]?.warning !== undefined).toBe(expect_.warning);
          const fifth = m.countAccepted({ orgId: ORG, taskId: "t4", at: AT });
          expect(fifth.warning !== undefined).toBe(expect_.secondWarning);
          break;
        }
        case "urgent-at-100": {
          const fill = meter(store);
          for (let i = 0; i < 5; i++) fill.countAccepted({ orgId: ORG, taskId: `t${i}`, at: AT });
          const urgent = fill.urgent({ orgId: ORG, taskId: "u1", at: AT });
          expect(urgent.allowed).toBe(expect_.allowed);
          expect(urgent.flagged).toBe(expect_.flagged);
          break;
        }
        case "urgent-cap": {
          const m = meter(store);
          const results = [];
          for (let i = 0; i < 4; i++) results.push(m.urgent({ orgId: ORG, taskId: `u${i}`, at: AT }));
          expect(results[3]?.item).toBeDefined(); // cap is 2, the 3rd+ item
          expect(expect_.item).toBe(true);
          break;
        }
        case "due-within-lead": {
          const m = meter(store);
          for (let i = 0; i < 5; i++) m.countAccepted({ orgId: ORG, taskId: `t${i}`, at: AT });
          const result = m.countAccepted({ orgId: ORG, taskId: "due-soon", at: AT, dueWithinLead: true });
          expect(result.deferred).toBe(expect_.deferred);
          expect(result.counted).toBe(expect_.counted);
          break;
        }
        default:
          throw new Error(`unknown allowance scenario ${c.scenario}`);
      }
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "contribution")) {
    it(`contribution: ${c.id}`, () => {
      const workloads: WorkloadPoint[] = [
        { id: "10x-tasks-baseline", axis: "tasks", scale: 10, costVariant: "baseline", floorUsd: 1, acceptedTasks: 50, urgentTasks: 5, costPerAcceptedUsd: 0.01, label: "measured" },
      ];
      const tables = contributionTable({ workloads, prices: [{ priceUsd: 2, plan: "Standard" }], allowance: 30 });
      const row = tables[0]?.rows[0];
      expect(row?.completed).toBe((c.expect ?? {}).completed);
      expect(row?.deferred).toBe((c.expect ?? {}).deferred);
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "price-rule")) {
    it(`price-rule: ${c.id}`, () => {
      const workloads: WorkloadPoint[] = [
        { id: "10x-tasks-baseline", axis: "tasks", scale: 10, costVariant: "baseline", floorUsd: 1, acceptedTasks: 50, urgentTasks: 5, costPerAcceptedUsd: 0.01, label: "measured" },
      ];
      const tables = contributionTable({ workloads, prices: [{ priceUsd: 2, plan: "Standard" }], allowance: 30 });
      const stressRows = [
        { workload: "10x-tasks-stress", completed: 30, deferred: 15, costUsd: 3, contributionUsd: -1, label: "estimated" as const },
      ];
      const results = priceRule({ tables, stressRows, toleranceUsd: 0.5 });
      expect(results[0]?.pass).toBe((c.expect ?? {}).pass);
      expect(results[0]?.reasons.join(" ")).toContain((c.expect ?? {}).reasonContains);
    });
  }
});
