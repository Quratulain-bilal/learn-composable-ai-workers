#!/usr/bin/env node
// Step 35: load test at ten times the pilot's monthly volume on staging,
// with made-up companies only (co-load-001..100, seeded by LOAD_SEED=1).
//
// Baseline: the bookkeeper pilot segment (interviews INT-07/INT-08) serves
// 7-12 shops at ~100 entries each = ~1,000 entries/month, 10 closes.
// Ten times that = 100 shops x 100 entries = 10,000 entries, and the busiest
// moment (the 1st of the month) = every close starting at once.
//
// Model cost: $0 - this script makes no model calls (tools and Workflows
// only). Budget cap: $0. Approved by the founder 2026-12-09.
//
// Usage: node test/load/run.mjs [baseUrl]
//   baseUrl defaults to the staging worker:
//   https://ledger-desk-staging.cloud-afternoon.workers.dev

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BASE =
  process.argv[2] ??
  "https://ledger-desk-staging.cloud-afternoon.workers.dev";
const CONCURRENCY = 50;
const SUSTAINED_TOTAL = 4000;
const PERIOD_BURST = "2026-12";
const PERIOD_SEED = "2026-11";
const CALL_TIMEOUT_MS = 30_000;

const tokenFor = (i) =>
  Buffer.from(
    JSON.stringify({
      userId: `load-owner-${i}`,
      activeCompanyId: `co-load-${String(i).padStart(3, "0")}`,
    }),
  ).toString("base64");

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.ceil((p / 100) * sorted.length) - 1,
  );
  return sorted[Math.max(0, idx)];
}

async function mcpCall(companyIndex, tool, args) {
  const started = performance.now();
  const res = await fetch(`${BASE}/mcp`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${tokenFor(companyIndex)}`,
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: tool, arguments: args },
    }),
    signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
  });
  const ms = performance.now() - started;
  const text = await res.text();
  const dataLine = text
    .split("\n")
    .find((l) => l.startsWith("data: "))
    ?.slice(6);
  let payload;
  try {
    payload = dataLine ? JSON.parse(dataLine) : JSON.parse(text);
  } catch {
    return {
      ms,
      http: res.status,
      ok: false,
      error: `unparseable response (${res.status}): ${text.slice(0, 200)}`,
    };
  }
  if (payload.error) {
    return {
      ms,
      http: res.status,
      ok: false,
      error: `rpc ${payload.error.code}: ${String(payload.error.message).slice(0, 200)}`,
      correlationId: payload.result?.structuredContent?.correlationId,
    };
  }
  const sc = payload.result?.structuredContent;
  const toolOk = payload.result?.isError ? false : (sc?.ok ?? true);
  return {
    ms,
    http: res.status,
    ok: res.ok && toolOk,
    error: toolOk
      ? undefined
      : String(sc?.error ?? "tool reported failure").slice(0, 200),
    correlationId: sc?.correlationId,
    summary: sc?.summary,
    data: sc?.data ?? sc,
  };
}

async function runPool(total, concurrency, taskFn) {
  const results = new Array(total);
  let next = 0;
  const worker = async () => {
    for (;;) {
      const i = next++;
      if (i >= total) return;
      results[i] = await taskFn(i);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(concurrency, total) }, worker),
  );
  return results;
}

function stats(results) {
  const ms = results.map((r) => r.ms).sort((a, b) => a - b);
  const errors = results.filter((r) => !r.ok);
  return {
    calls: results.length,
    errors: errors.length,
    errorRate: results.length ? errors.length / results.length : 0,
    p50: Math.round(percentile(ms, 50)),
    p95: Math.round(percentile(ms, 95)),
    p99: Math.round(percentile(ms, 99)),
    max: Math.round(ms[ms.length - 1] ?? 0),
    errorSamples: errors.slice(0, 5).map((r) => r.error),
    traceSamples: results
      .filter((r) => r.correlationId)
      .slice(0, 3)
      .map((r) => r.correlationId),
  };
}

const report = {
  startedAt: new Date().toISOString(),
  baseUrl: BASE,
  baseline: {
    pilotSegment: "10 shops x 100 entries = 1,000 entries/month, 10 closes",
    tenX: "100 shops x 100 entries = 10,000 entries, 100 closes at once",
  },
  modelCostUsd: 0,
  budgetCapUsd: 0,
  phases: {},
};

// --- Phase 0: verify the seed (and warm the isolates) -----------------------
console.log(`[0/4] verify seed against ${BASE}`);
const verify = await runPool(4, 4, (k) =>
  mcpCall(k + 1, "list_transactions", { month: PERIOD_SEED }),
);
const verifyOk = verify.every(
  (r) => r.ok && (r.data?.entries?.length ?? 0) === 100,
);
report.phases.verify = { ...stats(verify), seedRowsPerCompany: 100 };
console.log(
  `      4 companies x 100 rows: ${verifyOk ? "OK" : "FAILED - " + JSON.stringify(verify.map((r) => r.error ?? r.data?.entries?.length))}`,
);
if (!verifyOk) {
  report.finishedAt = new Date().toISOString();
  writeResults(report);
  console.error("Seed verification failed - is LOAD_SEED=1 on staging?");
  process.exit(1);
}

// --- Phase 1: the busiest moment - every close starting at once ------------
console.log("[1/4] burst: 100 closes starting at once");
const burstStarted = performance.now();
const burst = await runPool(100, 25, (i) =>
  mcpCall(i + 1, "start_close", {
    period: PERIOD_BURST,
    idempotencyKey: `load-close-${i + 1}-${Date.now()}`,
  }),
);
const burstSecs = (performance.now() - burstStarted) / 1000;
report.phases.burst = {
  ...stats(burst),
  wallSeconds: Math.round(burstSecs * 10) / 10,
  closesStarted: burst.filter((r) => r.ok).length,
};
console.log(
  `      ${report.phases.burst.closesStarted}/100 closes in ${report.phases.burst.wallSeconds}s, errors=${report.phases.burst.errors}`,
);

// --- Phase 2: sustained month of usage at 10x -------------------------------
console.log(`[2/4] sustained: ${SUSTAINED_TOTAL} calls at concurrency ${CONCURRENCY}`);
const mix = (i) => {
  const company = (i % 100) + 1;
  const bucket = i % 10;
  if (bucket < 6) {
    return [company, "list_transactions", { month: PERIOD_SEED }];
  }
  if (bucket < 8) {
    return [
      company,
      "ask_books",
      {
        question: "How much did we spend by category in November 2026?",
        asOf: `${PERIOD_SEED}-30`,
      },
    ];
  }
  if (bucket < 9) {
    return [
      company,
      "record_expense",
      {
        amount: `${250 + (i % 750)}.00`,
        currency: i % 10 === 9 ? "USD" : "PKR",
        vendor: `Load Vendor ${company}-${(i % 100) + 1}`,
        category: "supplies",
        occurredOn: "2026-12-01",
        idempotencyKey: `load-exp-${company}-${i}`,
      },
    ];
  }
  return [company, "get_close_status", { period: PERIOD_BURST }];
};
const sustainedStarted = performance.now();
const sustained = await runPool(SUSTAINED_TOTAL, CONCURRENCY, (i) => {
  const [company, tool, args] = mix(i);
  return mcpCall(company, tool, args);
});
const sustainedSecs = (performance.now() - sustainedStarted) / 1000;
report.phases.sustained = {
  ...stats(sustained),
  wallSeconds: Math.round(sustainedSecs * 10) / 10,
  rps: Math.round((SUSTAINED_TOTAL / sustainedSecs) * 10) / 10,
  byTool: {},
};
for (const tool of [
  "list_transactions",
  "ask_books",
  "record_expense",
  "get_close_status",
]) {
  const subset = sustained.filter(
    (_, i) => mix(i)[1] === tool,
  );
  report.phases.sustained.byTool[tool] = stats(subset);
}
console.log(
  `      ${SUSTAINED_TOTAL} calls in ${report.phases.sustained.wallSeconds}s (${report.phases.sustained.rps} rps), errors=${report.phases.sustained.errors}`,
);

// --- Phase 3: isolation - every load company sees only its own rows ---------
console.log("[3/4] isolation: 100 companies x own rows only");
const isolation = await runPool(100, 25, (i) =>
  mcpCall(i + 1, "list_transactions", { month: PERIOD_SEED }),
);
let leaks = 0;
let wrongCount = 0;
for (let i = 0; i < isolation.length; i++) {
  const entries = isolation[i].data?.entries ?? [];
  if (entries.length !== 100) wrongCount++;
  const ownPrefix = `Load Vendor ${i + 1}-`;
  for (const e of entries) {
    if (!String(e.vendor ?? "").startsWith(ownPrefix)) leaks++;
  }
}
report.phases.isolation = {
  ...stats(isolation),
  companiesChecked: 100,
  crossTenantLeaks: leaks,
  wrongRowCount: wrongCount,
};
console.log(
  `      leaks=${leaks}, wrongRowCount=${wrongCount} ${leaks === 0 && wrongCount === 0 ? "(PASS)" : "(FAIL)"}`,
);

report.finishedAt = new Date().toISOString();
const path = writeResults(report);
console.log(`\nresults: ${path}`);
console.log(
  `summary: burst ${report.phases.burst.closesStarted}/100 closes, sustained p95=${report.phases.sustained.p95}ms errors=${report.phases.sustained.errors}, isolation leaks=${leaks}`,
);

function writeResults(r) {
  const dir = dirname(fileURLToPath(import.meta.url));
  // One file per run, named by its start time - a later run never overwrites an earlier one.
  const out = join(dir, `results-${r.startedAt.slice(0, 16).replace(/:/g, "")}.json`);
  writeFileSync(out, JSON.stringify(r, null, 2));
  return out;
}
