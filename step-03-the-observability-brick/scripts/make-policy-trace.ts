/**
 * Renders trace.png for step 11 (the standing grant's limits) and writes the
 * raw points to traces/step11-grants.json.
 *
 *   node --experimental-transform-types scripts/make-policy-trace.ts
 *
 * Seven uses of the one grant on one day: five send, the sixth is blocked by
 * the daily cap with one notice, the seventh is blocked without a second
 * notice. No model is called.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { GrantBook, type SupplierRecord } from "../src/policy/grants.ts";

const NOW = "2027-03-03T08:00:00Z";
const ORG = "org:sunrise-bakery";
const supplierRecord: SupplierRecord = {
  supplier: "Metro Flour",
  address: "accounts@metroflour.example.com",
  confirmedByOwnerAt: "2027-02-01T00:00:00Z",
};

const book = new GrantBook(true);
book.create({
  grantId: "grant-1",
  orgId: ORG,
  by: { orgId: ORG, role: "owner", verified: true },
  supplierRecord,
  templateHash: "hash-1",
  now: NOW,
});

interface Point {
  use: number;
  outcome: string;
  notice?: string;
}

const points: Point[] = [];
for (let i = 1; i <= 7; i++) {
  const result = book.requestUse({
    orgId: ORG,
    grantId: "grant-1",
    evidence: {
      invoiceId: `MF-230${i}`,
      dueDate: "2027-02-25",
      bankFeedAsOf: "2027-03-03T07:50:00Z",
      sources: [
        { sourceId: "doc/inv", amountMinor: 8400000, live: true },
        { sourceId: "bank/row", amountMinor: 8400000, live: true },
      ],
      recipientAddress: supplierRecord.address,
      now: NOW,
    },
    templateHashNow: "hash-1",
    supplierRecord,
  });
  points.push({
    use: i,
    outcome: result.ok ? "sent" : `blocked (${result.reason})`,
    ...(!result.ok && result.notice ? { notice: result.notice } : {}),
  });
}

mkdirSync("traces", { recursive: true });
writeFileSync(join("traces", "step11-grants.json"), JSON.stringify(points, null, 2) + "\n");

const width = 980;
const rowH = 34;
const top = 100;
const height = top + points.length * rowH + 40;
const rows = points
  .map((p, i) => {
    const y = top + i * rowH;
    const sent = p.outcome === "sent";
    return `
    <text x="30" y="${y + 18}" fill="#e2e8f0" font-family="monospace" font-size="12">use ${p.use}</text>
    <rect x="120" y="${y + 8}" width="${sent ? 180 : 60}" height="14" rx="3" fill="${sent ? "#22c55e" : "#ef4444"}" opacity="0.9"/>
    <text x="320" y="${y + 18}" fill="#94a3b8" font-family="monospace" font-size="11">${p.outcome}${p.notice ? ` · notice: ${p.notice}` : ""}</text>`;
  })
  .join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#020617"/>
  <text x="30" y="34" fill="#e2e8f0" font-family="monospace" font-size="19" font-weight="bold">Step 11 - one grant, seven uses, the cap holds</text>
  <text x="30" y="56" fill="#64748b" font-family="monospace" font-size="12">chase-missing · 1 per invoice · 5 per company per day · raw points: traces/step11-grants.json</text>
  <text x="30" y="76" fill="#64748b" font-family="monospace" font-size="12">the sixth and seventh are blocked, and only the sixth carries the notice</text>
  <line x1="30" y1="88" x2="${width - 30}" y2="88" stroke="#1e293b" stroke-width="2"/>
  ${rows}
</svg>`;
await sharp(Buffer.from(svg)).png().toFile("trace.png");
console.log("wrote traces/step11-grants.json and trace.png");
for (const p of points) console.log(`use ${p.use}: ${p.outcome}${p.notice ? ` [notice]` : ""}`);
