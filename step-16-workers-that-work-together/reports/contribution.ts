/**
 * Step 36: the monthly contribution statement per customer and per worker,
 * built from usage rows (book 37.1-37.3, built as 37.8 describes).
 *
 * Contribution I  = revenue - direct cost of doing the work
 *                   (models, runtime, processes, review, other).
 * Contribution II = Contribution I - cost of learning - worker running costs
 *                   - platform costs (the last two only in the fleet totals;
 *                   they are not any one customer's cost).
 *
 * Fixed company costs (salaries, subscriptions, security reviews) are never
 * in a worker's or customer's statement (37.1's invariant).
 *
 * Money is exact integer micro-USD held as strings, added as BigInt, never
 * floats. Usage rows store micro-USD (cost_micro_usd); the book's spec asks
 * for nano-dollars because $0.0000005 is half a micro-dollar - that
 * precision is lost at the source (the row schema), not in this report, so
 * this report adds exactly what the rows can express and says so.
 *
 * Run: node --experimental-strip-types reports/contribution.ts [rows.json]
 * With no file it prints a clearly labelled demo month: there is no real
 * month to read - no paid close has run through the product, and production
 * usage rows still do not persist (the table is wired on the worker with
 * NEON_DATABASE_URL since 2026-12-12; production keeps the memory stand-in
 * until the cutover).
 */

import type { UsageRow } from "../src/usage.ts";

export type LineName =
  | "model"
  | "runtime"
  | "process"
  | "review"
  | "other"
  | "learning";

export interface StatementLines {
  modelMicroUsd: string;
  runtimeMicroUsd: string;
  processMicroUsd: string;
  reviewMicroUsd: string;
  otherMicroUsd: string;
  learningMicroUsd: string;
  reviewMinutes: number;
}

export interface ContributionStatement {
  id: string;
  revenueMicroUsd: string;
  lines: StatementLines;
  /** Doing the work only: revenue - direct costs. */
  contribution1MicroUsd: string;
  /** After learning, worker running costs and platform costs (totals only). */
  contribution2MicroUsd: string;
  /** Contribution II over revenue, in basis points (integer, exact). */
  marginBps: number;
}

export interface ContributionReport {
  byCompany: ContributionStatement[];
  byWorker: ContributionStatement[];
  totals: ContributionStatement;
  duplicateRows: number;
  warnings: string[];
}

export interface ContributionOptions {
  /** Revenue per company for the month, micro-USD. Missing company = 0. */
  revenueMicroUsdByCompany: Record<string, string>;
  /** Reviewer cost per hour, micro-USD ($12/hour = "12000000"). */
  reviewerHourlyMicroUsd: string;
  /** Cost of running the workers this month, micro-USD (fleet total). */
  workerCostsMicroUsd?: string;
  /** Cost of the platform this month, micro-USD (fleet total). */
  platformCostsMicroUsd?: string;
  /** The month's model bill from the provider, micro-USD, for reconciliation. */
  modelBillMicroUsd?: string;
}

const ZERO_LINES: StatementLines = {
  modelMicroUsd: "0",
  runtimeMicroUsd: "0",
  processMicroUsd: "0",
  reviewMicroUsd: "0",
  otherMicroUsd: "0",
  learningMicroUsd: "0",
  reviewMinutes: 0,
};

const LEARNING_NAME = /dream|learn|eval|consolidat|improve/i;

/** Which line a row belongs to. Learning wins over the row's kind (37.8). */
function lineFor(r: UsageRow): { line: LineName; misfiled: boolean } {
  if (!r.kind) throw new Error(`usage row ${r.correlationId} has no kind`);
  if (LEARNING_NAME.test(r.name)) {
    return { line: "learning", misfiled: r.kind !== "model_call" ? false : true };
  }
  switch (r.kind) {
    case "model_call":
      return { line: "model", misfiled: false };
    case "workflow_step":
      return { line: "runtime", misfiled: false };
    case "tool_call":
      return { line: "process", misfiled: false };
    case "close":
      return { line: "process", misfiled: false };
    case "review":
      return { line: "review", misfiled: false };
    default:
      return { line: "other", misfiled: false };
  }
}

function emptyLines(): StatementLines {
  return { ...ZERO_LINES };
}

function addTo(lines: StatementLines, line: LineName, micro: bigint): void {
  const key = `${line}MicroUsd` as const;
  lines[key] = (BigInt(lines[key]) + micro).toString();
}

/** Exact: minutes x hourly rate / 60, floor at the micro. */
function reviewCostMicro(minutes: number, hourlyMicro: bigint): bigint {
  return (BigInt(Math.round(minutes)) * hourlyMicro) / 60n;
}

/** Contribution arithmetic from a set of lines; shared with sensitivity. */
export function contributionFromLines(
  lines: StatementLines,
  revenue: bigint,
  extraBelowTheLine: bigint,
): {
  contribution1MicroUsd: string;
  contribution2MicroUsd: string;
  marginBps: number;
} {
  const direct =
    BigInt(lines.modelMicroUsd) +
    BigInt(lines.runtimeMicroUsd) +
    BigInt(lines.processMicroUsd) +
    BigInt(lines.reviewMicroUsd) +
    BigInt(lines.otherMicroUsd);
  const c1 = revenue - direct;
  const c2 = c1 - BigInt(lines.learningMicroUsd) - extraBelowTheLine;
  const marginBps = revenue === 0n ? 0 : Number((c2 * 10000n) / revenue);
  return {
    contribution1MicroUsd: c1.toString(),
    contribution2MicroUsd: c2.toString(),
    marginBps,
  };
}

function statement(
  id: string,
  lines: StatementLines,
  revenue: bigint,
  extraBelowTheLine: bigint,
): ContributionStatement {
  return {
    id,
    revenueMicroUsd: revenue.toString(),
    lines,
    ...contributionFromLines(lines, revenue, extraBelowTheLine),
  };
}

/**
 * Build the statement. Each usage row is counted once: rows that are
 * identical in every field are one call (a retry) and are reported.
 */
export function buildContributionStatement(
  rows: UsageRow[],
  options: ContributionOptions,
): ContributionReport {
  const hourly = BigInt(options.reviewerHourlyMicroUsd);
  const warnings: string[] = [];

  const seen = new Set<string>();
  const unique: UsageRow[] = [];
  let duplicateRows = 0;
  for (const r of rows) {
    const key = JSON.stringify(r);
    if (seen.has(key)) {
      duplicateRows += 1;
      continue;
    }
    seen.add(key);
    unique.push(r);
  }

  const perCompany = new Map<string, StatementLines>();
  const perWorker = new Map<string, StatementLines>();
  for (const r of unique) {
    const { line, misfiled } = lineFor(r);
    if (misfiled) {
      warnings.push(
        `row '${r.name}' (${r.correlationId}) is a learning run filed under kind '${r.kind}' - counted as learning`,
      );
    }
    const micro = BigInt(r.costMicroUsd || "0");
    // Each cost once: the row's own recorded cost plus, for review rows,
    // the reviewer's minutes at their hourly cost.
    const cost =
      micro + (line === "review" ? reviewCostMicro(r.reviewMinutes, hourly) : 0n);
    for (const map of [perCompany, perWorker]) {
      const id = map === perWorker ? `${r.companyId}:ledger-worker` : r.companyId;
      const lines = map.get(id) ?? emptyLines();
      addTo(lines, line, cost);
      if (line === "review") lines.reviewMinutes += r.reviewMinutes;
      map.set(id, lines);
    }
  }

  const revenueOf = (companyId: string): bigint =>
    BigInt(options.revenueMicroUsdByCompany[companyId] ?? "0");

  const byCompany = [...perCompany.entries()]
    .map(([id, lines]) => statement(id, lines, revenueOf(id), 0n))
    .sort((a, b) => a.id.localeCompare(b.id));
  const byWorker = [...perWorker.entries()]
    .map(([id, lines]) =>
      statement(id, lines, revenueOf(id.replace(/:ledger-worker$/, "")), 0n),
    )
    .sort((a, b) => a.id.localeCompare(b.id));

  const totalLines = emptyLines();
  for (const lines of perCompany.values()) {
    for (const key of Object.keys(totalLines) as Array<keyof StatementLines>) {
      if (key === "reviewMinutes") totalLines.reviewMinutes += lines.reviewMinutes;
      else totalLines[key] = (BigInt(totalLines[key]) + BigInt(lines[key])).toString();
    }
  }
  const totalRevenue = Object.values(options.revenueMicroUsdByCompany).reduce(
    (sum, v) => sum + BigInt(v),
    0n,
  );
  const belowTheLine =
    BigInt(options.workerCostsMicroUsd ?? "0") +
    BigInt(options.platformCostsMicroUsd ?? "0");
  const totals = statement("all", totalLines, totalRevenue, belowTheLine);

  if (options.modelBillMicroUsd) {
    const bill = BigInt(options.modelBillMicroUsd);
    const ours = BigInt(totals.lines.modelMicroUsd);
    if (bill > 0n) {
      const diff = ours > bill ? ours - bill : bill - ours;
      if (diff * 100n > bill * 2n) {
        warnings.push(
          `model total ${formatUsd(ours.toString())} differs from the provider bill ${formatUsd(bill.toString())} by more than 2%`,
        );
      }
    }
  }

  return { byCompany, byWorker, totals, duplicateRows, warnings };
}

/** Micro-USD integer string to a display string. */
export function formatUsd(micro: string): string {
  const v = BigInt(micro);
  const sign = v < 0n ? "-" : "";
  const abs = v < 0n ? -v : v;
  const dollars = abs / 1_000_000n;
  const cents = (abs % 1_000_000n).toString().padStart(6, "0");
  return `${sign}$${dollars}.${cents}`;
}

function printStatement(s: ContributionStatement, label: string): void {
  const l = s.lines;
  console.log(`${label} ${s.id}`);
  console.log(`  revenue             ${formatUsd(s.revenueMicroUsd)}`);
  console.log(`  models              ${formatUsd(l.modelMicroUsd)}`);
  console.log(`  runtime             ${formatUsd(l.runtimeMicroUsd)}`);
  console.log(`  processes           ${formatUsd(l.processMicroUsd)}`);
  console.log(
    `  review              ${formatUsd(l.reviewMicroUsd)} (${l.reviewMinutes} min)`,
  );
  console.log(`  other               ${formatUsd(l.otherMicroUsd)}`);
  console.log(`  = Contribution I    ${formatUsd(s.contribution1MicroUsd)}`);
  console.log(`  learning            ${formatUsd(l.learningMicroUsd)}`);
  console.log(`  = Contribution II   ${formatUsd(s.contribution2MicroUsd)} (${(s.marginBps / 100).toFixed(2)}%)`);
  console.log("");
}

/** Demo month rows - labelled as such; real rows come from the Neon table. */
export async function demoMonthRows(): Promise<UsageRow[]> {
  const { MemoryUsageStore, recordUsage } = await import("../src/usage.ts");
  const store = new MemoryUsageStore();
  for (let i = 0; i < 3; i += 1) {
    const companyId = `co-made-up-${i + 1}`;
    for (let j = 0; j < 4; j += 1) {
      const correlationId = `demo-${i}-${j}`;
      await recordUsage(store, {
        correlationId,
        companyId,
        jobId: correlationId,
        kind: "tool_call",
        name: "list_transactions",
        costMicroUsd: "300",
        durationMs: 180,
      });
      await recordUsage(store, {
        correlationId,
        companyId,
        jobId: correlationId,
        kind: "model_call",
        name: "ask_books",
        costMicroUsd: "4200",
        durationMs: 900,
      });
      await recordUsage(store, {
        correlationId,
        companyId,
        jobId: correlationId,
        kind: "close",
        name: "monthly_close",
        costMicroUsd: "1200",
        durationMs: 0,
      });
      await recordUsage(store, {
        correlationId,
        companyId,
        jobId: correlationId,
        kind: "review",
        name: "close_review",
        reviewMinutes: 6,
        costMicroUsd: "0",
        durationMs: 0,
      });
    }
  }
  return store.listAll();
}

/** Demo month - labelled as such; real rows come from the Neon usage table. */
async function main(): Promise<void> {
  const file = process.argv[2];
  let rows: UsageRow[];
  if (file) {
    const { readFileSync } = await import("node:fs");
    rows = JSON.parse(readFileSync(file, "utf8")) as UsageRow[];
  } else {
    rows = await demoMonthRows();
    console.log(
      "DEMO MONTH (made-up rows): no real month exists yet - no paid close has run through the persisted path. Pass a real rows file (from a worker with NEON_DATABASE_URL) to measure a real month.\n",
    );
  }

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

  for (const s of report.byCompany) printStatement(s, "customer");
  for (const s of report.byWorker) printStatement(s, "worker");
  printStatement(report.totals, "TOTAL");
  if (report.duplicateRows > 0) console.log(`duplicates skipped: ${report.duplicateRows}`);
  for (const w of report.warnings) console.log(`warning: ${w}`);
}

const isEntryPoint =
  process.argv[1] !== undefined &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop() ?? "");

if (isEntryPoint) {
  await main();
}
