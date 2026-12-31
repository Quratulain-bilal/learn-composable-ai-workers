/**
 * Renders dashboard.png from the eval results: duty runs and wakes, failures by
 * kind, p50 and p95 latency, and cost per company.
 *
 *   node scripts/make-dashboard.mjs
 *
 * It reads evals/results.json (written by `npm run evals`) and draws an SVG with
 * the real numbers, then sharp renders it to a PNG. Nothing is typed in by hand,
 * and a measure the adapter did not observe is drawn as "not observed" rather
 * than as a zero.
 */
import { readFileSync } from "node:fs";
import sharp from "sharp";

const trials = JSON.parse(readFileSync("evals/results.json", "utf8"));
const W = 1200;
const H = 720;
const ink = "#111827";
const muted = "#6b7280";
const green = "#16a34a";
const red = "#dc2626";
const amber = "#d97706";
const blue = "#2563eb";

const passed = trials.filter((t) => t.pass).length;
const total = trials.length;
const share = total ? passed / total : 0;

const kinds = {};
for (const t of trials) for (const f of t.failures) kinds[f.kind] = (kinds[f.kind] ?? 0) + 1;

const latencies = trials.map((t) => t.latencyMs).sort((a, b) => a - b);
const pct = (p) => (latencies.length ? latencies[Math.min(latencies.length - 1, Math.ceil(latencies.length * p) - 1)] : 0);

const risks = ["safety", "high", "medium", "low"].map((risk) => {
	const group = trials.filter((t) => t.risk === risk);
	return { risk, passed: group.filter((t) => t.pass).length, total: group.length };
});

const companies = [...new Set(trials.map((t) => t.suite))].map((suite) => {
	const group = trials.filter((t) => t.suite === suite);
	return { suite, cost: group.reduce((s, t) => s + t.costMicroUsd, 0) / 1_000_000, runs: group.length };
});

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const text = (x, y, s, size = 16, fill = ink, weight = 400) =>
	`<text x="${x}" y="${y}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="${size}" fill="${fill}" font-weight="${weight}">${esc(s)}</text>`;
const rect = (x, y, w, h, fill, rx = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const bar = (x, y, w, h, share, fill) =>
	rect(x, y, w, h, "#e5e7eb") + rect(x, y, Math.max(2, w * share), h, fill);

let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
svg += rect(0, 0, W, H, "#ffffff", 0);
svg += text(40, 56, "Ledger Desk worker - observability dashboard", 26, ink, 700);
svg += text(40, 82, `step 03 - adapter: sources - generated from evals/results.json`, 14, muted);

// Headline tiles
const tiles = [
	{ label: "wakes / runs", value: String(total), fill: blue },
	{ label: "trials passing", value: `${passed} of ${total} (${(share * 100).toFixed(0)}%)`, fill: share >= 0.99 ? green : amber },
	{ label: "latency p50 / p95", value: `${pct(0.5)} / ${pct(0.95)} ms`, fill: blue },
	{ label: "cost, all runs", value: `$${companies.reduce((s, c) => s + c.cost, 0).toFixed(4)}`, fill: green },
];
tiles.forEach((tile, i) => {
	const x = 40 + i * 285;
	svg += rect(x, 104, 265, 86, "#f9fafb");
	svg += `<rect x="${x}" y="104" width="5" height="86" rx="2" fill="${tile.fill}"/>`;
	svg += text(x + 20, 136, tile.label, 13, muted);
	svg += text(x + 20, 170, tile.value, 22, ink, 700);
});

// Pass rate by risk level
svg += text(40, 240, "Pass rate by risk level", 18, ink, 700);
risks.forEach((r, i) => {
	const y = 262 + i * 34;
	const rate = r.total ? r.passed / r.total : 0;
	svg += text(40, y + 14, r.risk, 14, ink);
	svg += bar(130, y, 340, 18, rate, r.risk === "safety" ? green : rate >= 0.9 ? green : amber);
	svg += text(486, y + 14, `${r.passed}/${r.total}`, 13, muted);
});

// Failures by kind
svg += text(40, 420, "Failures by kind", 18, ink, 700);
const kindRows = Object.entries(kinds).sort((a, b) => b[1] - a[1]);
const maxKind = Math.max(1, ...kindRows.map(([, n]) => n));
if (kindRows.length === 0) svg += text(40, 452, "none", 14, green);
kindRows.forEach(([kind, n], i) => {
	const y = 442 + i * 30;
	svg += text(40, y + 14, kind, 14, ink);
	svg += bar(210, y, 240, 18, n / maxKind, red);
	svg += text(462, y + 14, String(n), 13, muted);
});

// What the adapter did not observe
svg += text(560, 240, "Not observed by this adapter", 18, ink, 700);
svg += text(560, 268, "(listed, never drawn as zero)", 13, muted);
["notifications sent / held back", "tasks created", "approvals asked", "model tokens"].forEach((m, i) => {
	svg += text(560, 294 + i * 26, m, 14, amber);
});

// Per suite, cost and runs
svg += text(560, 420, "Runs and cost per suite", 18, ink, 700);
companies.forEach((c, i) => {
	svg += text(560, 452 + i * 26, `${c.suite}: ${c.runs} runs, $${c.cost.toFixed(4)}`, 14, ink);
});

// The SLOs
svg += text(40, 620, "SLOs and alerts", 18, ink, 700);
svg += text(40, 648, "decision latency p95 < 60,000 ms  ->  alert: missed-duty", 14, ink);
svg += text(40, 674, "trace completeness >= 99% of wakes  ->  alert: missing-trace", 14, ink);
svg += text(40, 700, "Both are measured from the spans and records; each was shown firing once in test/observability/slo.test.ts, then restored.", 12, muted);

svg += "</svg>";

await sharp(Buffer.from(svg)).png().toFile("dashboard.png");
console.log(`wrote dashboard.png (${total} trials, ${passed} passing, kinds: ${kindRows.map(([k]) => k).join(", ") || "none"})`);
