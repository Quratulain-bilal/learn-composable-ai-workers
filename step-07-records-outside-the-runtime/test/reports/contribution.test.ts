import { describe, expect, it } from "vitest";
import {
  buildContributionStatement,
  formatUsd,
  type ContributionOptions,
} from "../../reports/contribution.ts";
import type { UsageRow } from "../../src/usage.ts";

const HOUR = { reviewerHourlyMicroUsd: "12000000" }; // $12 an hour

function row(over: Partial<UsageRow>): UsageRow {
  return {
    correlationId: "corr-1",
    companyId: "co-a",
    kind: "tool_call",
    name: "list_transactions",
    tokensIn: 0,
    tokensOut: 0,
    costMicroUsd: "0",
    reviewMinutes: 0,
    outcome: "accepted",
    at: "2026-11-10T09:00:00.000Z",
    ...over,
  };
}

const options: ContributionOptions = {
  ...HOUR,
  revenueMicroUsdByCompany: { "co-a": "15000000000" }, // PKR 15,000 ~ $54, shown as micro-USD
};

describe("contribution statement", () => {
  it("counts a retried call once (two rows, same call) and names the duplicate", () => {
    const retry = row({
      kind: "model_call",
      name: "ask_books",
      costMicroUsd: "5000",
    });
    const report = buildContributionStatement([retry, { ...retry }], options);
    expect(report.byCompany[0]?.lines.modelMicroUsd).toBe("5000");
    expect(report.duplicateRows).toBe(1);
  });

  it("moves a learning run filed under the wrong kind to learning and names it", () => {
    const dreaming = row({
      kind: "model_call", // wrong: this is a learning run
      name: "dreaming_consolidate",
      costMicroUsd: "700",
    });
    const report = buildContributionStatement([dreaming], options);
    const stmt = report.byCompany[0]!;
    expect(stmt.lines.learningMicroUsd).toBe("700");
    expect(stmt.lines.modelMicroUsd).toBe("0");
    expect(stmt.contribution1MicroUsd).toBe(stmt.revenueMicroUsd);
    expect(stmt.contribution2MicroUsd).toBe(
      (BigInt(stmt.revenueMicroUsd) - 700n).toString(),
    );
    expect(report.warnings.join(" ")).toContain("dreaming_consolidate");
  });

  it(
    "adds money exactly: a million calls of one micro-dollar is $1.00",
    () => {
      const rows = Array.from({ length: 1_000_000 }, (_, i) =>
        row({
          correlationId: `corr-${i}`,
          kind: "model_call",
          name: `call-${i}`,
          costMicroUsd: "1",
        }),
      );
      const report = buildContributionStatement(rows, options);
      expect(report.totals.lines.modelMicroUsd).toBe("1000000");
      expect(formatUsd(report.totals.lines.modelMicroUsd)).toBe("$1.000000");
    },
    60_000,
  );

  it("warns when the model total differs from the provider bill by more than 2%", () => {
    const rows = [row({ kind: "model_call", costMicroUsd: "4100000" })];
    const off = buildContributionStatement(rows, {
      ...options,
      modelBillMicroUsd: "3400000",
    });
    expect(off.warnings.join(" ")).toMatch(/bill/i);
    const close = buildContributionStatement(rows, {
      ...options,
      modelBillMicroUsd: "4100000",
    });
    expect(close.warnings.join(" ")).not.toMatch(/bill/i);
  });

  it("charges review minutes at the reviewer's hourly cost", () => {
    const rows = [row({ kind: "review", name: "close_review", reviewMinutes: 30 })];
    const report = buildContributionStatement(rows, options);
    // 30 minutes at $12/hour = $6.00 = 6,000,000 micro
    expect(report.totals.lines.reviewMicroUsd).toBe("6000000");
    expect(report.totals.lines.reviewMinutes).toBe(30);
  });

  it("computes Contribution I and II with worker and platform costs", () => {
    const rows = [
      row({ kind: "tool_call", costMicroUsd: "1000" }),
      row({ correlationId: "corr-2", kind: "workflow_step", costMicroUsd: "2000" }),
      row({ correlationId: "corr-3", kind: "model_call", costMicroUsd: "3000" }),
    ];
    const report = buildContributionStatement(rows, {
      ...options,
      workerCostsMicroUsd: "500",
      platformCostsMicroUsd: "500",
    });
    const t = report.totals;
    expect(t.contribution1MicroUsd).toBe(
      (BigInt(t.revenueMicroUsd) - 6000n).toString(),
    );
    expect(t.contribution2MicroUsd).toBe(
      (BigInt(t.contribution1MicroUsd) - 1000n).toString(),
    );
  });

  it("fails the report on a row with no kind", () => {
    expect(() =>
      buildContributionStatement(
        [row({ kind: undefined as unknown as UsageRow["kind"] })],
        options,
      ),
    ).toThrow(/kind/i);
  });

  it("keeps companies separate: one company never sees another's rows", () => {
    const rows = [
      row({ companyId: "co-a", costMicroUsd: "100" }),
      row({ companyId: "co-b", correlationId: "corr-b", costMicroUsd: "900" }),
    ];
    const report = buildContributionStatement(rows, {
      ...options,
      revenueMicroUsdByCompany: { "co-a": "1000", "co-b": "1000" },
    });
    const a = report.byCompany.find((s) => s.id === "co-a")!;
    const b = report.byCompany.find((s) => s.id === "co-b")!;
    expect(a.lines.processMicroUsd).toBe("100");
    expect(b.lines.processMicroUsd).toBe("900");
  });
});
