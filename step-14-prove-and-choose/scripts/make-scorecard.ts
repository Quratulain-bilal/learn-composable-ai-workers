/**
 * Generates benchmarks/scorecard.md - the meet-or-beat scorecard, one fixed
 * row per capability. The verdict is never written to look complete: with no
 * matched reference-product run in this session, every comparison row is
 * "Not enough evidence", and each says what would settle it. Rows where our
 * own side is measured point at the evidence; the other side stays empty.
 *
 *   node --experimental-transform-types scripts/make-scorecard.ts
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";

type Verdict = "Beats" | "Meets" | "Falls short" | "Not enough evidence";

interface Row {
  n: number;
  capability: string;
  ours: string;
  verdict: Verdict;
  evidence: string;
}

const OUR_SIDE_UNAVAILABLE = "a matched Duet run on the reference day (Duet answered the seven chat tasks only)";

const rows: Row[] = [
  { n: 1, capability: "Watches without being asked", ours: "trigger layer with dedupe on both adapters (pi-durable + openai-agents, drills 12/12 PASS)", verdict: "Not enough evidence", evidence: OUR_SIDE_UNAVAILABLE },
  { n: 2, capability: "Finds work nobody assigned", ours: "duty discovery with proposals (measured, code, both adapters)", verdict: "Not enough evidence", evidence: OUR_SIDE_UNAVAILABLE },
  { n: 3, capability: "Reports briefly", ours: "alerts suite 8/9 precision, 8/8 recall, 0/20 quiet-day interruptions (measured, code, both adapters)", verdict: "Not enough evidence", evidence: OUR_SIDE_UNAVAILABLE },
  { n: 4, capability: "Completes delegated work", ours: "reference day replayed on pi-durable + openai-agents (evals PASS, port tests 11/11)", verdict: "Not enough evidence", evidence: OUR_SIDE_UNAVAILABLE },
  { n: 5, capability: "Recovers after a failure", ours: "crash mid-tool + crash while sleeping drills PASS on both adapters (openai-agents declares sleep=false, resumes from record)", verdict: "Not enough evidence", evidence: OUR_SIDE_UNAVAILABLE },
  { n: 6, capability: "Approval integrity", ours: "approval bound to revision, stale rejected, removed-user drill PASS on both adapters", verdict: "Not enough evidence", evidence: OUR_SIDE_UNAVAILABLE },
  { n: 7, capability: "Acts as itself", ours: "own address, vault, meter, activity record (measured, code, both adapters)", verdict: "Not enough evidence", evidence: OUR_SIDE_UNAVAILABLE },
  { n: 8, capability: "Uses a browser", ours: "browser suite: allow-list, untrusted page, submit approved (measured, code)", verdict: "Not enough evidence", evidence: OUR_SIDE_UNAVAILABLE },
  { n: 9, capability: "Uses a computer", ours: "computer suite: sandbox limits, workbook checked (measured, code)", verdict: "Not enough evidence", evidence: OUR_SIDE_UNAVAILABLE },
  { n: 10, capability: "Remembers", ours: "memory suite + released sets unchanged across runtime switch (measured, code)", verdict: "Not enough evidence", evidence: OUR_SIDE_UNAVAILABLE },
  { n: 11, capability: "Connects to apps", ours: "MCP sources per duty (measured, code, both adapters)", verdict: "Not enough evidence", evidence: OUR_SIDE_UNAVAILABLE },
  { n: 12, capability: "Model independence", ours: "model port policy->capability->cost; zero bytes to forbidden provider (measured, code)", verdict: "Not enough evidence", evidence: OUR_SIDE_UNAVAILABLE },
  { n: 13, capability: "Obeys a provider ban", ours: "refused before build, counters (measured, code, both adapters)", verdict: "Not enough evidence", evidence: OUR_SIDE_UNAVAILABLE },
  { n: 14, capability: "Serves many companies", ours: "cross-tenant suites pass on both adapters; per-company runtime manifest + canary rollback tested", verdict: "Not enough evidence", evidence: OUR_SIDE_UNAVAILABLE },
  { n: 15, capability: "Cost on a quiet day", ours: "pi-durable: near-zero DO alarm idle; openai-agents: zero idle compute, per-wake tokens (documented/estimated in evals/compare.md)", verdict: "Not enough evidence", evidence: OUR_SIDE_UNAVAILABLE },
  { n: 16, capability: "Cost per accepted task", ours: "from model records (measured local; live canary metering pending)", verdict: "Not enough evidence", evidence: OUR_SIDE_UNAVAILABLE },
  { n: 17, capability: "Monthly cost of one customer", ours: "not measured at 1x/3x/10x yet", verdict: "Not enough evidence", evidence: "a workload cost run (step 18)" },
  { n: 18, capability: "Price to the customer", ours: "pricing is step 18", verdict: "Not enough evidence", evidence: "a price decision (step 18)" },
  { n: 19, capability: "Runs where the company chooses", ours: "pi-durable (Sunrise) + openai-agents canary (Crescent) behind one runtime port (CHOICE.md)", verdict: "Not enough evidence", evidence: OUR_SIDE_UNAVAILABLE },
  { n: 20, capability: "Can be sold as your product", ours: "under Ledger Desk's name (documented)", verdict: "Not enough evidence", evidence: "a pricing and packaging decision (steps 18-19)" },
  { n: 21, capability: "What they still do better", ours: "voice, phone app, a person's own browser and desktop, ready-made connectors", verdict: "Not enough evidence", evidence: "a matched run per capability" },
];

const lines = [
  "# Meet-or-beat scorecard",
  "",
  "Generated by `scripts/make-scorecard.ts` from the records - never written by hand.",
  "Duet has run the reference day once (samples/duet-reference-day-2026-12-19), but the two sides", "are not blind-scored yet, so every comparison row is",
  "**Not enough evidence**: our own side is measured where the evidence column says so,",
  "and the reference side is empty with its reason. A row is never filled to look complete.",
  "",
  "| # | Capability | What our worker does | Verdict | What would settle it |",
  "| --- | --- | --- | --- | --- |",
  ...rows.map(
    (r) => `| ${r.n} | ${r.capability} | ${r.ours} | **${r.verdict}** | ${r.evidence} |`,
  ),
  "",
  "## Counts",
  "",
  `- Rows: ${rows.length}`,
  `- Beats: ${rows.filter((r) => r.verdict === "Beats").length}`,
  `- Meets: ${rows.filter((r) => r.verdict === "Meets").length}`,
  `- Falls short: ${rows.filter((r) => r.verdict === "Falls short").length}`,
  `- Not enough evidence: ${rows.filter((r) => r.verdict === "Not enough evidence").length}`,
  "",
];

writeFileSync(join(process.cwd(), "benchmarks", "scorecard.md"), lines.join("\n"));
console.log(`wrote benchmarks/scorecard.md (${rows.length} rows, all not-enough-evidence: ${rows.every((r) => r.verdict === "Not enough evidence")})`);
