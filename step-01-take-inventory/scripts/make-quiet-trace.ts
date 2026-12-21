/**
 * Renders trace.png for a quiet day (step 7) and writes the raw points to
 * traces/step07-quiet-day.json.
 *
 *   node --experimental-transform-types scripts/make-quiet-trace.ts
 *
 * Tuesday 2 March 2027 at Sunrise Bakery: receipts, a 450 bank fee, a Gulf
 * Pack statement with nothing overdue, a tax newsletter that does not apply.
 * Every event is routine, so every tier is brief or never and no notification
 * is sent. No model is called.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { decideTier, type EventClass, type InterruptionRule } from "../src/triggers/interrupt.ts";

const rule: InterruptionRule = {
  dutyId: "watch-bills",
  interruptNow: ["payroll-rule-fails", "cutoff-risk", "data-trust", "source-down", "deadline-risk"],
  waitForBrief: ["other"],
  neverMention: [],
};

const events: Array<{ at: string; label: string; eventClass: EventClass }> = [
  { at: "2027-03-02T09:00:00+05:00", label: "bank fee 450", eventClass: "other" },
  { at: "2027-03-02T10:00:00+05:00", label: "Gulf Pack statement, nothing overdue", eventClass: "other" },
  { at: "2027-03-02T10:00:00+05:00", label: "tax newsletter (does not apply)", eventClass: "other" },
  { at: "2027-03-02T10:00:00+05:00", label: "receipts x3", eventClass: "other" },
];

interface Point {
  at: string;
  label: string;
  tier: string;
  notifications: number;
}

const points: Point[] = events.map((e) => {
  const decision = decideTier({
    rule,
    eventClass: e.eventClass,
    now: e.at,
    tz: "Asia/Karachi",
    quietHours: { start: "22:00", end: "07:00" },
  });
  return { at: e.at, label: e.label, tier: decision.tier, notifications: 0 };
});

mkdirSync("traces", { recursive: true });
writeFileSync(join("traces", "step07-quiet-day.json"), JSON.stringify(points, null, 2) + "\n");

const width = 720;
const rowH = 56;
const top = 56;
const height = top + points.length * rowH + 24;
const rows = points
  .map((p, i) => {
    const y = top + i * rowH;
    const color = p.tier === "brief" ? "#0e7490" : p.tier === "never" ? "#6b7280" : "#b45309";
    return `
    <text x="16" y="${y + 18}" font-family="monospace" font-size="13" fill="#222">${p.label}</text>
    <rect x="16" y="${y + 26}" width="${16 + p.tier.length * 8}" height="16" fill="${color}"/>
    <text x="24" y="${y + 38}" font-family="monospace" font-size="11" fill="#fff">${p.tier}</text>
    <text x="220" y="${y + 38}" font-family="monospace" font-size="12" fill="#333">notifications ${p.notifications}</text>`;
  })
  .join("\n");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <rect width="${width}" height="${height}" fill="#fafaf9"/>
  <text x="16" y="24" font-family="sans-serif" font-size="16" font-weight="bold" fill="#111">Step 7 - a quiet day sends nothing</text>
  <text x="16" y="42" font-family="sans-serif" font-size="12" fill="#555">Sunrise Bakery, 2027-03-02. Raw points: traces/step07-quiet-day.json</text>
  ${rows}
</svg>`;

await sharp(Buffer.from(svg)).png().toFile("trace.png");
console.log("wrote traces/step07-quiet-day.json and trace.png");
for (const p of points) console.log(p.at, p.label, p.tier, `notifications=${p.notifications}`);
