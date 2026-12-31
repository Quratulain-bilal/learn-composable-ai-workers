/**
 * Renders trace.png: one run per provider as an outbound-request timeline.
 *
 *   node --experimental-strip-types scripts/make-trace.ts
 *
 * Reads the newest run JSON per provider under benchmarks/models/qualification-runs/
 * and writes step-04-dates-money-and-the-record/trace.png (one panel per provider).
 * The image is the run evidence: every outbound row is a tick, coloured by
 * status, so a reviewer can see what left and when without a key in view.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const RUNS_DIR = join(process.cwd(), "benchmarks", "models", "qualification-runs");

interface OutboundRow {
	requestId: string;
	status: string;
	startedAt: string;
	finishedAt?: string;
	tokensIn: number;
	tokensOut: number;
}
interface Run {
	date: string;
	provider: string;
	modelId: string;
	duty: string;
	calls: number;
	retries: number;
	costMicroUsd: number;
	tokens: { input: number; output: number };
	latencyMs?: { median: number; p95: number };
	outbound: OutboundRow[];
}

/** The fullest run file for one provider (most outbound rows = most complete). */
function newest(provider: string): Run {
	const files = readdirSync(RUNS_DIR)
		.filter((f) => new RegExp(`^\\d{4}-\\d{2}-\\d{2}-${provider}-`).test(f) && f.endsWith(".json"))
		.sort();
	let best: Run | undefined;
	for (const f of files) {
		const run = JSON.parse(readFileSync(join(RUNS_DIR, f), "utf8")) as Run;
		if (!best || run.outbound.length > best.outbound.length) best = run;
	}
	if (!best) throw new Error(`no run files for ${provider}`);
	return best;
}

const esc = (s: unknown): string =>
	String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function panel(run: Run, x: number, y: number, w: number, h: number): string {
	const pad = 28;
	const innerW = w - pad * 2;
	const rows = run.outbound;
	const t0 = Math.min(...rows.map((r) => Date.parse(r.startedAt)));
	const t1 = Math.max(...rows.map((r) => Date.parse(r.finishedAt ?? r.startedAt)));
	const span = Math.max(t1 - t0, 1);
	const statusColor: Record<string, string> = {
		sent: "#3b82f6",
		completed: "#22c55e",
		error: "#ef4444",
	};
	const ticks = rows
		.map((r) => {
			const tx = pad + ((Date.parse(r.startedAt) - t0) / span) * innerW;
			const c = statusColor[r.status] ?? "#94a3b8";
			// A completed request also shows how long it took: a fainter tail.
			const dur = r.finishedAt ? ((Date.parse(r.finishedAt) - Date.parse(r.startedAt)) / span) * innerW : 0;
			const tail =
				r.status === "completed" && dur > 0.5
					? `<rect x="${tx.toFixed(1)}" y="${y + 96}" width="${Math.max(dur, 1).toFixed(1)}" height="3" fill="${c}" opacity="0.35"/>`
					: "";
			return `${tail}<rect x="${(tx - 1).toFixed(1)}" y="${y + 88}" width="2.2" height="14" rx="1" fill="${c}"/>`;
		})
		.join("");
	const errCount = rows.filter((r) => r.status === "error").length;
	const compCount = rows.filter((r) => r.status === "completed").length;
	const latency = run.latencyMs ? `median ${run.latencyMs.median}ms · p95 ${run.latencyMs.p95}ms` : "";
	return `
  <g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#0f172a" stroke="#334155"/>
    <text x="${x + pad}" y="${y + 34}" fill="#f8fafc" font-family="monospace" font-size="17" font-weight="bold">${esc(run.provider)} · ${esc(run.modelId)}</text>
    <text x="${x + pad}" y="${y + 58}" fill="#94a3b8" font-family="monospace" font-size="13">${esc(run.duty)} · ${esc(run.date)} · ${run.calls} calls · ${run.retries} retries · ${run.costMicroUsd} micro-USD</text>
    <text x="${x + pad}" y="${y + 76}" fill="#64748b" font-family="monospace" font-size="12">${esc(run.tokens.input)}+${esc(run.tokens.output)} tokens · ${latency}</text>
    <line x1="${x + pad}" y1="${y + 95}" x2="${x + w - pad}" y2="${y + 95}" stroke="#1e293b" stroke-width="2"/>
    ${ticks}
    <text x="${x + pad}" y="${y + 126}" fill="#64748b" font-family="monospace" font-size="11">start</text>
    <text x="${x + w - pad}" y="${y + 126}" fill="#64748b" font-family="monospace" font-size="11" text-anchor="end">end</text>
    <rect x="${x + pad}" y="${y + h - 30}" width="10" height="10" fill="#22c55e"/><text x="${x + pad + 16}" y="${y + h - 21}" fill="#94a3b8" font-family="monospace" font-size="11">completed ${compCount}</text>
    <rect x="${x + pad + 130}" y="${y + h - 30}" width="10" height="10" fill="#3b82f6"/><text x="${x + pad + 146}" y="${y + h - 21}" fill="#94a3b8" font-family="monospace" font-size="11">sent ${rows.length - compCount - errCount}</text>
    <rect x="${x + pad + 240}" y="${y + h - 30}" width="10" height="10" fill="#ef4444"/><text x="${x + pad + 256}" y="${y + h - 21}" fill="#94a3b8" font-family="monospace" font-size="11">error ${errCount}</text>
  </g>`;
}

const W = 980;
const H = 560;
const workers = newest("workers-ai");
const groq = newest("groq");
const openai = newest("openai");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#020617"/>
  <text x="30" y="34" fill="#e2e8f0" font-family="monospace" font-size="19" font-weight="bold">Step 03 qualification run — outbound request trace</text>
  <text x="30" y="56" fill="#64748b" font-family="monospace" font-size="12">one run per provider · every tick is one outbound model request · no key shown</text>
  ${panel(workers, 20, 72, W - 40, 150)}
  ${panel(groq, 20, 234, W - 40, 150)}
  ${panel(openai, 20, 396, W - 40, 150)}
</svg>`;

await sharp(Buffer.from(svg)).png().toFile(join(process.cwd(), "trace.png"));
console.log(`wrote trace.png (workers-ai: ${workers.provider}/${workers.modelId}, groq: ${groq.provider}/${groq.modelId}, openai: ${openai.provider}/${openai.modelId})`);
