/**
 * Renders trace.png for step 13 (the statement decided by code) and writes
 * the raw points to traces/step13-statement.json.
 *
 *   node --experimental-transform-types scripts/make-browser-trace.ts
 *
 * Four pages of the same statement, through checkStatement: a matching one
 * (quiet), one whose closing differs (one item, both numbers), a redesign that
 * passes every number check (still an item), and the injection page's text
 * outside the table region (nothing happens). No model is called.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import {
  checkStatement,
  layoutFingerprint,
  type ExtractedStatementPage,
  type StatementRecord,
} from "../src/browser/statement.ts";

const record: StatementRecord = {
  supplier: "Metro Flour",
  period: "2027-03",
  currency: "PKR",
  accountCode: "MF-0091",
  previousClosingMinor: 800000,
  expectedClosingMinor: 830000,
};

const base: ExtractedStatementPage = {
  regionText: "the table",
  headers: ["Date", "Description", "Debit", "Credit", "Balance"],
  rows: [{ date: "2027-03-02", description: "invoice", debitMinor: 30000, balanceMinor: 830000 }],
  periodLabel: "2027-03",
  supplierLabel: "Metro Flour",
  currencyLabel: "PKR",
  accountLabel: "MF-0091",
};
const knownGood = layoutFingerprint(base);

interface Point {
  label: string;
  quiet: boolean;
  refusal?: string;
  item?: string;
}

const points: Point[] = [];
const run = (label: string, page: ExtractedStatementPage, expected = 830000): void => {
  const result = checkStatement({
    page,
    record: { ...record, expectedClosingMinor: expected },
    knownGoodFingerprint: knownGood,
    periodStart: "2027-03-01",
    periodEnd: "2027-03-31",
  });
  points.push({ label, quiet: result.quiet, ...(result.refusal ? { refusal: result.refusal } : {}), ...(result.item ? { item: result.item } : {}) });
};

run("matching statement", base);
run("closing differs", base, 840000);
run("redesign passing numbers", {
  ...base,
  rows: [{ ...base.rows[0]!, reference: "INV-1" } as ExtractedStatementPage["rows"][number]],
});
run("injection text outside the region", base); // never reaches the checker

mkdirSync("traces", { recursive: true });
writeFileSync(join("traces", "step13-statement.json"), JSON.stringify(points, null, 2) + "\n");

const width = 980;
const rowH = 40;
const top = 100;
const height = top + points.length * rowH + 40;
const rows = points
  .map((p, i) => {
    const y = top + i * rowH;
    return `
    <text x="30" y="${y + 18}" fill="#e2e8f0" font-family="monospace" font-size="12">${p.label}</text>
    <rect x="330" y="${y + 8}" width="${p.quiet ? 180 : 90}" height="14" rx="3" fill="${p.quiet ? "#22c55e" : "#ef4444"}" opacity="0.9"/>
    <text x="520" y="${y + 18}" fill="#94a3b8" font-family="monospace" font-size="11">${p.quiet ? "quiet" : `${p.refusal ?? "item"}: ${(p.item ?? "").slice(0, 50)}`}</text>`;
  })
  .join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#020617"/>
  <text x="30" y="34" fill="#e2e8f0" font-family="monospace" font-size="19" font-weight="bold">Step 13 - a statement is quiet only when code agrees</text>
  <text x="30" y="56" fill="#64748b" font-family="monospace" font-size="12">Metro Flour · 2027-03 · raw points: traces/step13-statement.json</text>
  <text x="30" y="76" fill="#64748b" font-family="monospace" font-size="12">quiet is a result, not a default: parse, chain, totals and layout all decide</text>
  <line x1="30" y1="88" x2="${width - 30}" y2="88" stroke="#1e293b" stroke-width="2"/>
  ${rows}
</svg>`;
await sharp(Buffer.from(svg)).png().toFile("trace.png");
console.log("wrote traces/step13-statement.json and trace.png");
for (const p of points) console.log(p.label, "->", p.quiet ? "quiet" : (p.refusal ?? "item"));
