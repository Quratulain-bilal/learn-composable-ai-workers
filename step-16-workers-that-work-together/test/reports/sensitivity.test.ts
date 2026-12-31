import { describe, expect, it } from "vitest";
import { runSensitivity } from "../../reports/sensitivity.ts";
import type { StatementLines } from "../../reports/contribution.ts";

const lines: StatementLines = {
  modelMicroUsd: "1000",
  runtimeMicroUsd: "0",
  processMicroUsd: "0",
  reviewMicroUsd: "1000000",
  otherMicroUsd: "0",
  learningMicroUsd: "0",
  reviewMinutes: 5,
};

const companies = [{ id: "co-a", revenueMicroUsd: "10000000", lines }];

describe("sensitivity runner", () => {
  it("moves Contribution II more when the review rate doubles than when models cost 65% less", () => {
    const [review, cheap] = runSensitivity(companies, [
      { label: "review 20%", change: { reviewRateBps: 2000 } },
      { label: "economy", change: { modelFactorBps: 3500 } },
    ]);
    const base = BigInt("10000000") - 1000000n - 1000n;
    const reviewDelta = base - BigInt(review!.totalContribution2MicroUsd);
    const cheapDelta = base - BigInt(cheap!.totalContribution2MicroUsd);
    expect(reviewDelta).toBeGreaterThan(cheapDelta);
  });

  it("is exact: a 5x context tier multiplies only the model line", () => {
    const [long] = runSensitivity(companies, [
      { label: "tier", change: { contextFactorBps: 50000 } },
    ]);
    expect(BigInt(long!.totalContribution2MicroUsd)).toBe(
      10000000n - 1000000n - 5000n,
    );
  });
});
