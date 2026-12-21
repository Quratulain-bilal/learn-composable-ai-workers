/**
 * Renders trace.png for step 9 from the decision log.
 *
 *   node --experimental-transform-types scripts/replay.ts
 *   node --experimental-transform-types scripts/make-replay-trace.ts
 *
 * One bar per local hour: deliveries (grey) and the model calls they caused
 * (amber). The duplicate and the routine receipts add deliveries but no call.
 */
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

interface LogRow {
  at: string;
  status: string;
  modelCalls: number;
}

const log = JSON.parse(readFileSync(join("traces", "step09-decision-log.json"), "utf8")) as LogRow[];

const byHour = new Map<string, { deliveries: number; modelCalls: number }>();
for (const row of log) {
  const hour = `${row.at.slice(11, 13)}:00`;
  const current = byHour.get(hour) ?? { deliveries: 0, modelCalls: 0 };
  current.deliveries += 1;
  current.modelCalls += row.modelCalls;
  byHour.set(hour, current);
}
const hours = [...byHour.entries()].sort(([a], [b]) => a.localeCompare(b));

const W = 980;
const rowH = 40;
const top = 100;
const H = top + hours.length * rowH + 40;
const maxDeliveries = Math.max(...hours.map(([, v]) => v.deliveries));

const rowsSvg = hours
  .map(([hour, v], i) => {
    const y = top + i * rowH;
    const wDeliveries = (v.deliveries / maxDeliveries) * 300;
    const wCalls = (v.modelCalls / maxDeliveries) * 300;
    return `
    <text x="30" y="${y + 18}" fill="#e2e8f0" font-family="monospace" font-size="12">${hour}</text>
    <rect x="120" y="${y + 6}" width="${wDeliveries.toFixed(1)}" height="10" rx="2" fill="#334155"/>
    <rect x="120" y="${y + 18}" width="${wCalls.toFixed(1)}" height="10" rx="2" fill="#f59e0b"/>
    <text x="440" y="${y + 22}" fill="#94a3b8" font-family="monospace" font-size="11">${v.deliveries} deliveries · ${v.modelCalls} model calls</text>`;
  })
  .join("");

const totalCalls = log.reduce((s, r) => s + r.modelCalls, 0);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#020617"/>
  <text x="30" y="34" fill="#e2e8f0" font-family="monospace" font-size="19" font-weight="bold">Step 09 reference day - deliveries vs model calls</text>
  <text x="30" y="56" fill="#64748b" font-family="monospace" font-size="12">${log.length} deliveries · ${totalCalls} model calls · grey = deliveries, amber = calls · from traces/step09-decision-log.json</text>
  <text x="30" y="76" fill="#64748b" font-family="monospace" font-size="12">the duplicate and the routine receipts add deliveries but no call</text>
  <line x1="30" y1="88" x2="${W - 30}" y2="88" stroke="#1e293b" stroke-width="2"/>
  ${rowsSvg}
</svg>`;

mkdirSync("traces", { recursive: true });
await sharp(Buffer.from(svg)).png().toFile("trace.png");
console.log(`wrote trace.png (${hours.length} hours, ${totalCalls} model calls)`);
