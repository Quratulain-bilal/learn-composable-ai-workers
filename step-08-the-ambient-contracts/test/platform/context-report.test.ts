import { describe, expect, it } from "vitest";
import { planContext } from "../../src/platform/context";
import { buildRoutingReport } from "../../src/platform/routing-report";
import type { PlatformUsage } from "../../src/platform/workers";

const row = (companyId: string, workerId: string, activity: string): PlatformUsage => ({
  companyId,
  workerId,
  workerVersion: 1,
  activity,
  correlationId: crypto.randomUUID(),
  at: "2026-12-09T00:00:00Z",
});

describe("context planner", () => {
  it("keeps everything that fits, in priority order, with one correlation ID", () => {
    const planned = planContext(
      { correlationId: "corr-1" },
      [
        { id: "mem", kind: "memory", text: "x".repeat(40) },
        { id: "ins", kind: "instructions", text: "y".repeat(40) },
        { id: "case", kind: "case", text: "z".repeat(40) },
      ],
      1000,
    );
    expect(planned.correlationId).toBe("corr-1");
    expect(planned.sources.map((s) => s.id)).toEqual(["ins", "case", "mem"]);
    expect(planned.dropped).toHaveLength(0);
  });

  it("drops memory before the case when over budget", () => {
    const planned = planContext(
      { correlationId: "corr-2" },
      [
        { id: "ins", kind: "instructions", text: "y".repeat(40) }, // 10 tokens
        { id: "case", kind: "case", text: "z".repeat(40) }, // 10
        { id: "mem", kind: "memory", text: "x".repeat(40) }, // 10
      ],
      25,
    );
    expect(planned.sources.map((s) => s.id)).toEqual(["ins", "case"]);
    expect(planned.dropped).toEqual(["mem"]);
  });

  it("refuses when the instructions alone do not fit", () => {
    expect(() =>
      planContext({ correlationId: "c" }, [{ id: "ins", kind: "instructions", text: "y".repeat(400) }], 10),
    ).toThrow(/instructions do not fit/);
  });
});

describe("routing report", () => {
  it("counts calls per worker, activity and company, and lists fallbacks", () => {
    const report = buildRoutingReport(
      [
        row("co-a", "categorizer", "categorize"),
        row("co-a", "categorizer", "categorize"),
        row("co-b", "close", "close"),
      ],
      [{ activity: "categorize", dataClass: "customer-financial", from: "open-weight", to: "frontier" }],
    );
    expect(report.totalCalls).toBe(3);
    expect(report.byWorker).toEqual({ categorizer: 2, close: 1 });
    expect(report.byActivity).toEqual({ categorize: 2, close: 1 });
    expect(report.byCompany).toEqual({ "co-a": 2, "co-b": 1 });
    expect(report.fallbacks).toHaveLength(1);
    expect(report.fallbacks[0]).toMatchObject({ from: "open-weight", to: "frontier" });
  });

  it("an empty week is an empty report, not an error", () => {
    expect(buildRoutingReport([])).toMatchObject({ totalCalls: 0, fallbacks: [] });
  });
});
