/**
 * Weekly usage report (step 25, book 36.8).
 *
 * Runs against made-up jobs only (the real baseline starts step 26).
 * Usage:
 *   node scripts/weekly-report.mjs
 *   node scripts/weekly-report.mjs --jobs 50
 *
 * Prints JSON: active companies, jobs, cost, and the share of work a
 * person accepted without correcting (verified-autonomy baseline).
 */

import {
  MemoryUsageStore,
  buildWeeklyReport,
  recordUsage,
} from "../src/usage.ts";

const argIndex = process.argv.indexOf("--jobs");
const jobCount =
  argIndex >= 0 && process.argv[argIndex + 1]
    ? Number(process.argv[argIndex + 1])
    : 50;

if (!Number.isFinite(jobCount) || jobCount < 1) {
  console.error("--jobs must be a positive number");
  process.exit(1);
}

const companies = [
  "co-made-up-1",
  "co-made-up-2",
  "co-made-up-3",
  "co-made-up-4",
  "co-made-up-5",
];

const now = new Date();
const store = new MemoryUsageStore();

for (let i = 0; i < jobCount; i += 1) {
  const companyId = companies[i % companies.length];
  const correlationId = `made-up-job-${i}`;
  // Deterministic synthetic mix: every 5th close needed a correction.
  const closeOutcome = i % 5 === 0 ? "corrected" : "accepted";
  await recordUsage(store, {
    correlationId,
    companyId,
    jobId: correlationId,
    kind: "close",
    name: "monthly_close",
    outcome: closeOutcome,
    costMicroUsd: "1200",
    now,
  });
  await recordUsage(store, {
    correlationId,
    companyId,
    jobId: correlationId,
    kind: "tool_call",
    name: "list_transactions",
    outcome: "accepted",
    costMicroUsd: "300",
    now,
  });
}

const rows = await store.listAll();
const report = buildWeeklyReport(rows, now);

console.log(
  JSON.stringify(
    {
      note: "MADE-UP BASELINE ONLY — real baseline starts step 26",
      jobsRequested: jobCount,
      report,
      acceptedWithoutCorrectionPct:
        report.acceptedWithoutCorrection === null
          ? null
          : Math.round(report.acceptedWithoutCorrection * 1000) / 10,
    },
    null,
    2,
  ),
);
