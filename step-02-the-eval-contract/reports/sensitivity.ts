/**
 * Step 36: sensitivity runner (book 37.3, Lab 37 Task 4).
 *
 * Takes a measured statement's lines and re-runs the contribution arithmetic
 * with ONE assumption changed at a time:
 *   - review rate: 5%, 10%, 20% (scales review minutes and their cost)
 *   - model mix: all work on the economy model (a price assumption, not a
 *     measurement) and on a premium model
 *   - context length: the next price tier up (long-context multiplier)
 *
 * The measured numbers stay yours; only the formulas are applied. Factors
 * are labelled ASSUMPTION in the output - they are not measured prices.
 *
 * Run: node --experimental-strip-types reports/sensitivity.ts
 */

import {
  contributionFromLines,
  demoMonthRows,
  formatUsd,
  type StatementLines,
} from "./contribution.ts";

export interface SensitivityCase {
  label: string;
  totalContribution2MicroUsd: string;
  perCompany: Array<{ id: string; contribution2MicroUsd: string }>;
}

const REVIEW_RATES_BPS = [500, 1000, 2000];
/** ASSUMPTION: relative model cost of the mixes (not measured prices). */
const MODEL_MIX = [
  { label: "model mix: economy", factorBps: 3500 },
  { label: "model mix: premium", factorBps: 18000 },
];
/** ASSUMPTION: the next context tier costs 5x per token (book 37.2's Haiku tier). */
const CONTEXT_TIER_FACTOR_BPS = 50000;

function scale(value: string, factorBps: number): string {
  return ((BigInt(value) * BigInt(factorBps)) / 10000n).toString();
}

function withChanges(
  lines: StatementLines,
  change: Partial<{
    reviewRateBps: number;
    modelFactorBps: number;
    contextFactorBps: number;
  }>,
): StatementLines {
  const next: StatementLines = { ...lines };
  if (change.reviewRateBps !== undefined) {
    // The measured month is the 10% policy (1000 bps): each case is the
    // measured review scaled to the new rate.
    next.reviewMicroUsd = (
      (BigInt(lines.reviewMicroUsd) * BigInt(change.reviewRateBps)) /
      1000n
    ).toString();
    next.reviewMinutes = Math.round(
      (lines.reviewMinutes * change.reviewRateBps) / 1000,
    );
  }
  if (change.modelFactorBps !== undefined) {
    next.modelMicroUsd = scale(lines.modelMicroUsd, change.modelFactorBps);
  }
  if (change.contextFactorBps !== undefined) {
    next.modelMicroUsd = scale(next.modelMicroUsd, change.contextFactorBps);
  }
  return next;
}

export function runSensitivity(
  companies: Array<{ id: string; revenueMicroUsd: string; lines: StatementLines }>,
  cases: Array<{
    label: string;
    change: Partial<{
      reviewRateBps: number;
      modelFactorBps: number;
      contextFactorBps: number;
    }>;
  }>,
): SensitivityCase[] {
  return cases.map(({ label, change }) => {
    const perCompany = companies.map((c) => {
      const lines = withChanges(c.lines, change);
      const { contribution2MicroUsd } = contributionFromLines(
        lines,
        BigInt(c.revenueMicroUsd),
        0n,
      );
      return { id: c.id, contribution2MicroUsd };
    });
    const total = perCompany.reduce(
      (sum, c) => sum + BigInt(c.contribution2MicroUsd),
      0n,
    );
    return {
      label,
      totalContribution2MicroUsd: total.toString(),
      perCompany,
    };
  });
}

async function main(): Promise<void> {
  const { buildContributionStatement } = await import("./contribution.ts");
  const rows = await demoMonthRows();
  const report = buildContributionStatement(rows, {
    revenueMicroUsdByCompany: {
      "co-made-up-1": "54000000",
      "co-made-up-2": "54000000",
      "co-made-up-3": "54000000",
    },
    reviewerHourlyMicroUsd: "12000000",
    workerCostsMicroUsd: "2000000",
    platformCostsMicroUsd: "1000000",
  });
  const base = report.byCompany;
  const cases = [
    ...REVIEW_RATES_BPS.map((bps) => ({
      label: `review rate ${bps / 100}%`,
      change: { reviewRateBps: bps },
    })),
    ...MODEL_MIX.map((m) => ({
      label: `${m.label} (ASSUMPTION)`,
      change: { modelFactorBps: m.factorBps },
    })),
    {
      label: "context: next price tier (ASSUMPTION)",
      change: { contextFactorBps: CONTEXT_TIER_FACTOR_BPS },
    },
  ];
  console.log("DEMO MONTH - sensitivity on made-up rows\n");
  console.log(`base Contribution II (all customers): ${formatUsd(report.totals.contribution2MicroUsd)}\n`);
  for (const c of runSensitivity(base, cases)) {
    console.log(`${c.label}: ${formatUsd(c.totalContribution2MicroUsd)}`);
  }
}

const isEntryPoint =
  process.argv[1] !== undefined &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop() ?? "");

if (isEntryPoint) {
  await main();
}
