import { describe, expect, it } from "vitest";
import {
  baseInputs,
  breakEvenCustomers,
  runModel,
  scenarios,
  type ModelInputs,
} from "../../reports/financial-model.ts";

/**
 * Step 49: the core calculations. A model is only as honest as its labels,
 * so the labels are tested too.
 */

const inputs = (over: Partial<ModelInputs> = {}): ModelInputs => ({
  ...baseInputs(),
  newCustomersPerMonth: { value: 2, label: "assumed", source: "test" },
  churnPctPerMonth: { value: 1, label: "assumed", source: "test" },
  ...over,
});

describe("financial model", () => {
  it("break-even is fixed costs divided by contribution, rounded up", () => {
    const i = inputs({
      fixedCostsCentsPerMonth: { value: 100000, label: "assumed", source: "t" },
      contributionPerCustomerCents: { value: 30000, label: "assumed", source: "t" },
    });
    // 1000.00 / 300.00 = 3.33 -> 4 shops
    expect(breakEvenCustomers(i)).toBe(4);
  });

  it("a month's net is contribution minus fixed costs", () => {
    const out = runModel(inputs(), "expected");
    const first = out.rows[0]!;
    expect(first.netCents).toBe(first.contributionCents - first.fixedCents);
    expect(first.customers).toBe(2); // first month: 0 churned, 2 new
  });

  it("customers grow by new minus churned", () => {
    const out = runModel(inputs(), "expected");
    // 10% churn: month 2 = 2 - 0 (1% of 2 rounds to 0) + 2 = 4
    expect(out.rows[1]!.customers).toBe(4);
  });

  it("runs exactly twelve months and reports runway from cash", () => {
    const noCash = runModel(inputs(), "expected");
    expect(noCash.rows).toHaveLength(12);
    expect(noCash.runwayMonths).toBe(0); // starts at 0, month 1 is negative
    expect(noCash.minCashCents).toBeLessThan(0);

    const funded = runModel(
      inputs({ startingCashCents: { value: 500000, label: "assumed", source: "t" } }),
      "expected",
    );
    expect(funded.runwayMonths).toBeGreaterThan(0);
    expect(funded.minCashCents).toBe(500000 + noCash.minCashCents);
  });

  it("the fast scenario is never worse than the slow one by month 12", () => {
    const [slow, , fast] = scenarios();
    const slowOut = runModel(slow!, "slow");
    const fastOut = runModel(fast!, "fast");
    expect(fastOut.rows[11]!.customers).toBeGreaterThan(slowOut.rows[11]!.customers);
    expect(fastOut.rows[11]!.cashCents).toBeGreaterThan(slowOut.rows[11]!.cashCents);
  });

  it("revenue is split by the three earning routes and adds up", () => {
    const out = runModel(
      inputs({
        routeShares: {
          value: { services: 60, recurring: 35, training: 5 },
          label: "assumed",
          source: "t",
        },
      }),
      "expected",
    );
    for (const r of out.rows) {
      const split = r.routes.services + r.routes.recurring + r.routes.training;
      // Rounding may lose a cent; never more.
      expect(Math.abs(split - r.revenueCents)).toBeLessThanOrEqual(1);
    }
  });

  it("every input says whether it is measured or assumed, with its source", () => {
    for (const s of scenarios()) {
      for (const k of Object.keys(s) as Array<keyof ModelInputs>) {
        expect(["measured", "assumed"]).toContain(s[k].label);
        expect(s[k].source.length).toBeGreaterThan(0);
      }
    }
  });
});
