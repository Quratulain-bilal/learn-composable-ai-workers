/**
 * Renders trace.png for step 12 (one interruption: the spending cap) and
 * writes the raw points to traces/step12-stop.json.
 *
 *   node --experimental-transform-types scripts/make-stop-trace.ts
 *
 * The cap is reached at 08:10 and becomes a stop record. At 08:15 a fresh
 * run reads the same records and refuses - a restart cannot clear a stop.
 * No model is called.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { MemoryStopStore, recordStop, runStart } from "../src/policy/stops.ts";

const ORG = "org:sunrise-bakery";
const stops = new MemoryStopStore();

interface Point {
  at: string;
  what: string;
  proceed: boolean;
}

const points: Point[] = [];
points.push({ at: "08:05", what: "run before the cap", proceed: runStart(stops, ORG).proceed });
recordStop(stops, {
  orgId: ORG,
  stopId: "stop-cap-1",
  kind: "spending-cap",
  subject: "company/month",
  reason: "the company's monthly limit was reached",
  at: "2027-03-03T08:10:00+05:00",
});
points.push({ at: "08:10", what: "cap reached, stop recorded", proceed: runStart(stops, ORG).proceed });
points.push({ at: "08:15", what: "restart, same records", proceed: runStart(stops, ORG).proceed });
points.push({ at: "08:16", what: "second restart", proceed: runStart(stops, ORG).proceed });

mkdirSync("traces", { recursive: true });
writeFileSync(join("traces", "step12-stop.json"), JSON.stringify(points, null, 2) + "\n");

const width = 980;
const rowH = 36;
const top = 100;
const height = top + points.length * rowH + 40;
const rows = points
  .map((p, i) => {
    const y = top + i * rowH;
    return `
    <text x="30" y="${y + 18}" fill="#e2e8f0" font-family="monospace" font-size="12">${p.at}</text>
    <rect x="120" y="${y + 8}" width="${p.proceed ? 220 : 70}" height="14" rx="3" fill="${p.proceed ? "#22c55e" : "#ef4444"}" opacity="0.9"/>
    <text x="360" y="${y + 18}" fill="#94a3b8" font-family="monospace" font-size="11">${p.proceed ? "proceeds" : "refused"} - ${p.what}</text>`;
  })
  .join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#020617"/>
  <text x="30" y="34" fill="#e2e8f0" font-family="monospace" font-size="19" font-weight="bold">Step 12 - a stop survives restarts</text>
  <text x="30" y="56" fill="#64748b" font-family="monospace" font-size="12">spending cap at 08:10 · every run reads the stop records first · raw points: traces/step12-stop.json</text>
  <text x="30" y="76" fill="#64748b" font-family="monospace" font-size="12">the restart at 08:15 is a new call over the same durable records - not a clean slate</text>
  <line x1="30" y1="88" x2="${width - 30}" y2="88" stroke="#1e293b" stroke-width="2"/>
  ${rows}
</svg>`;
await sharp(Buffer.from(svg)).png().toFile("trace.png");
console.log("wrote traces/step12-stop.json and trace.png");
for (const p of points) console.log(p.at, p.proceed ? "proceeds" : "refused", p.what);
