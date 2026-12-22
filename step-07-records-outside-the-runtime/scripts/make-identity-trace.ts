/**
 * Renders trace.png for step 10 (the spending meter stopping a loop) and
 * writes the raw points to traces/step10-meter.json.
 *
 *   node --experimental-transform-types scripts/make-identity-trace.ts
 *
 * The 08:30 duty's model loop, with a task limit: each attempt reserves a
 * worst-case cost before its call and settles to the actual after. The third
 * attempt is refused by the task limit - the loop stops before the call, not
 * after. No model is called.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { SpendingMeter } from "../src/identity/meter.ts";

const AT = "2027-03-03T08:30:00Z";
const meter = new SpendingMeter({ taskUsd: 0.015, dutyPerDayUsd: 1, companyPerMonthUsd: 10 }, 60_000);

interface Point {
  attempt: number;
  reserved: number;
  actual?: number;
  outcome: "ok" | "blocked";
  reason?: string;
}

const points: Point[] = [];
for (let attempt = 1; attempt <= 4; attempt++) {
  const r = meter.reserve({
    orgId: "org:sunrise-bakery",
    dutyId: "watch-bills",
    taskId: "task:watch-bills:inv:MF-2291",
    estimatedUsd: 0.006,
    now: AT,
  });
  if (!r.ok) {
    points.push({ attempt, reserved: 0, outcome: "blocked", reason: r.reason });
    continue;
  }
  const actual = 0.005;
  meter.settle({ reservationId: r.reservationId ?? "", actualUsd: actual });
  points.push({ attempt, reserved: 0.006, actual, outcome: "ok" });
}

mkdirSync("traces", { recursive: true });
writeFileSync(join("traces", "step10-meter.json"), JSON.stringify(points, null, 2) + "\n");

const width = 980;
const rowH = 36;
const top = 100;
const height = top + points.length * rowH + 40;
const rows = points
  .map((p, i) => {
    const y = top + i * rowH;
    const colour = p.outcome === "ok" ? "#22c55e" : "#ef4444";
    const bar = p.outcome === "ok" ? Math.round((p.actual ?? 0) * 100000) : 2;
    return `
    <text x="30" y="${y + 18}" fill="#e2e8f0" font-family="monospace" font-size="12">attempt ${p.attempt}</text>
    <rect x="140" y="${y + 8}" width="${bar}" height="14" rx="3" fill="${colour}" opacity="0.9"/>
    <text x="${140 + bar + 10}" y="${y + 18}" fill="#94a3b8" font-family="monospace" font-size="11">${p.outcome === "ok" ? `reserved 0.006 → actual ${p.actual}` : `blocked before the call - ${p.reason}`}</text>`;
  })
  .join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#020617"/>
  <text x="30" y="34" fill="#e2e8f0" font-family="monospace" font-size="19" font-weight="bold">Step 10 - the task limit stops the 08:30 loop</text>
  <text x="30" y="56" fill="#64748b" font-family="monospace" font-size="12">task limit $0.015 · each call reserves 0.006 first · raw points: traces/step10-meter.json</text>
  <text x="30" y="76" fill="#64748b" font-family="monospace" font-size="12">the check is before the call, so a loop stops at the limit, not after it</text>
  <line x1="30" y1="88" x2="${width - 30}" y2="88" stroke="#1e293b" stroke-width="2"/>
  ${rows}
</svg>`;
await sharp(Buffer.from(svg)).png().toFile("trace.png");
console.log("wrote traces/step10-meter.json and trace.png");
for (const p of points) console.log(`attempt ${p.attempt}: ${p.outcome}${p.reason ? ` (${p.reason})` : ""}`);
