/**
 * Renders trace.png for step 19: the real runs' counts.
 *
 *   node --experimental-transform-types scripts/make-step19-trace.ts
 *
 * Data: evals/report.md, reports/independent-deployment@v1.yaml,
 * reports/reproduction@v1.yaml. No model is called.
 */
import sharp from "sharp";

const width = 1000;
const barH = 28;
const rows: Array<{ label: string; value: number; max: number; color: string; text: string }> = [
	{ label: "Full suite - passed", value: 1215, max: 1215, color: "#2e7d32", text: "1215" },
	{ label: "Full suite - skipped (live, no keys)", value: 3, max: 1215, color: "#90a4ae", text: "3" },
	{ label: "Full suite - failed", value: 0, max: 1215, color: "#c62828", text: "0" },
	{ label: "Cross-tenant (3 files)", value: 27, max: 1215, color: "#1565c0", text: "27 pass" },
	{ label: "Portability", value: 11, max: 1215, color: "#1565c0", text: "11 pass" },
];

const top = 90;
const left = 340;
const chartW = 560;
let body = "";
rows.forEach((r, i) => {
	const y = top + i * (barH + 22);
	const w = Math.max(r.value === 0 ? 2 : (r.value / r.max) * chartW, r.value === 0 ? 2 : 4);
	body += `<text x="20" y="${y + 19}" font-size="16" fill="#263238">${r.label}</text>`;
	body += `<rect x="${left}" y="${y}" width="${w}" height="${barH}" rx="4" fill="${r.color}"/>`;
	body += `<text x="${left + w + 10}" y="${y + 19}" font-size="16" fill="#263238">${r.text}</text>`;
});
const modesY = top + rows.length * (barH + 22) + 30;
const modes = [
	["Hosted", "deployed - live MCP session: 7 tasks, tools worked", "#2e7d32"],
	["Bring your own key", "suites only - no live customer key", "#f9a825"],
	["Independent", "Zubaisha's own deployment - get_close_status answered", "#2e7d32"],
] as const;
modes.forEach(([name, text, color], i) => {
	const y = modesY + i * 34;
	body += `<rect x="20" y="${y}" width="16" height="16" rx="3" fill="${color}"/>`;
	body += `<text x="48" y="${y + 14}" font-size="16" fill="#263238"><tspan font-weight="600">${name}:</tspan> ${text}</text>`;
});
const gateY = modesY + modes.length * 34 + 16;
body += `<rect x="20" y="${gateY}" width="120" height="30" rx="6" fill="#2e7d32"/>`;
body += `<text x="80" y="${gateY + 21}" font-size="17" fill="#fff" text-anchor="middle" font-weight="700">GATE PASSED</text>`;
body += `<text x="160" y="${gateY + 21}" font-size="16" fill="#263238">npm run gate, 19 Dec 2026</text>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${gateY + 80}">
<rect width="100%" height="100%" fill="#fafafa"/>
<text x="20" y="42" font-size="24" font-weight="700" fill="#111">Step 19 - the real runs (19 December 2026)</text>
<text x="20" y="70" font-size="15" fill="#546e7a">Counts from evals/report.md and the two reports; bars scaled to 1215.</text>
${body}
</svg>`;
await sharp(Buffer.from(svg)).png().toFile("trace.png");
console.log("wrote trace.png");
