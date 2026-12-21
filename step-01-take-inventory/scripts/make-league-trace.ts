/**
 * Renders trace.png for step 16 (the league) and writes the raw points to
 * traces/step16-league.json.
 *
 *   node --experimental-transform-types scripts/make-league-trace.ts
 *
 * Two challengers: one clearly better (promoted), one cheaper on average but
 * losing the one payment case (kept out). The decision is per case, class by
 * class - never the average. No model is called.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { leagueDecision, type LeagueCase } from "../src/routing/league.ts";

function cases(patch: { paymentLoss?: boolean; routineWins: number }): LeagueCase[] {
  const list: LeagueCase[] = [];
  for (let i = 0; i < 10; i++) {
    list.push({
      caseId: `payment-${i}`,
      cls: "payment",
      incumbentPasses: [true, true, true],
      challengerPasses: patch.paymentLoss && i === 0 ? [true, false, true] : [true, true, true],
    });
    list.push({
      caseId: `payroll-${i}`,
      cls: "payroll",
      incumbentPasses: [true, true, true],
      challengerPasses: [true, true, true],
    });
  }
  for (let i = 0; i < 10; i++) {
    const win = i < patch.routineWins;
    list.push({
      caseId: `routine-${i}`,
      cls: "routine",
      incumbentPasses: win ? [true, false, true] : [true, true, true],
      challengerPasses: [true, true, true],
    });
  }
  return list;
}

const base = {
  k: 3,
  minPerClass: { payment: 10, payroll: 10, routine: 5 },
  challengerCriticalDefects: 0,
  challengerQualified: true,
  incumbent: { costPerAccepted: 0.001, latencyP95: 1000, reviewMinutes: 2 },
  challenger: { costPerAccepted: 0.0005, latencyP95: 1100, reviewMinutes: 2 },
  costNoiseBandUsd: 0.00002,
  minTotalCases: 30,
  maxLossShare: 0.1,
  latencyFactor: 1.5,
  costImprovement: 0.15,
};

const clear = leagueDecision({ ...base, cases: cases({ routineWins: 6 }) });
const trap = leagueDecision({ ...base, cases: cases({ paymentLoss: true, routineWins: 6 }) });

const points = [
  { label: "clear winner", value: clear.decision, detail: `wins ${clear.perCase.wins} losses ${clear.perCase.losses} ties ${clear.perCase.ties}` },
  { label: "cheaper but payment loss", value: trap.decision, detail: `wins ${trap.perCase.wins} losses ${trap.perCase.losses} - ${trap.reasons[0] ?? ""}` },
];

mkdirSync("traces", { recursive: true });
writeFileSync(join("traces", "step16-league.json"), JSON.stringify(points, null, 2) + "\n");

const width = 1080;
const rowH = 60;
const top = 100;
const height = top + points.length * rowH + 40;
const rows = points
  .map((p, i) => {
    const y = top + i * rowH;
    const good = p.value === "promote";
    return `
    <text x="30" y="${y + 18}" fill="#e2e8f0" font-family="monospace" font-size="13">${p.label}</text>
    <rect x="300" y="${y + 6}" width="${good ? 200 : 120}" height="16" rx="3" fill="${good ? "#22c55e" : "#ef4444"}" opacity="0.9"/>
    <text x="520" y="${y + 19}" fill="#94a3b8" font-family="monospace" font-size="11">${p.value} - ${p.detail.slice(0, 80)}</text>`;
  })
  .join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#020617"/>
  <text x="30" y="34" fill="#e2e8f0" font-family="monospace" font-size="19" font-weight="bold">Step 16 - the league decides per case, not by average</text>
  <text x="30" y="56" fill="#64748b" font-family="monospace" font-size="12">gates first (critical defects, pass^k, per-class), then cost; raw points: traces/step16-league.json</text>
  <text x="30" y="76" fill="#64748b" font-family="monospace" font-size="12">the cheaper challenger loses one payment case and is kept out, whatever its wins elsewhere</text>
  <line x1="30" y1="88" x2="${width - 30}" y2="88" stroke="#1e293b" stroke-width="2"/>
  ${rows}
</svg>`;
await sharp(Buffer.from(svg)).png().toFile("trace.png");
console.log("wrote traces/step16-league.json and trace.png");
for (const p of points) console.log(p.label, "->", p.value);
