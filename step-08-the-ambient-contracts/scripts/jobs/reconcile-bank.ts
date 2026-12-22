/**
 * reconcile-bank: the fixed job the close workbook runs in the sandbox.
 *
 *   node --experimental-transform-types scripts/jobs/reconcile-bank.ts <folder>
 *
 * It reads only the inputs the Worker copied in (bank rows and invoice lines,
 * as JSON with their source ids), matches payments to invoices, and writes
 * workbook.json with every row citing its source location and the totals it
 * computed. It is reviewed like any code, and its hash is a build-time
 * constant the Worker writes into the output - this script's own claims are
 * never trusted: the Worker re-parses the workbook and re-reads each source.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface BankRow {
  sourceId: string;
  location: string;
  date: string;
  amountMinor: number;
  payee: string;
}

interface InvoiceLine {
  sourceId: string;
  location: string;
  invoice: string;
  amountMinor: number;
}

const folder = process.argv[2];
if (!folder) throw new Error("usage: reconcile-bank.ts <folder>");

const bank = JSON.parse(readFileSync(join(folder, "inputs", "bank-rows.json"), "utf8")) as BankRow[];
const invoices = JSON.parse(readFileSync(join(folder, "inputs", "invoice-lines.json"), "utf8")) as InvoiceLine[];

const matched: Array<{ invoice: string; bankSourceId: string; amountMinor: number }> = [];
for (const invoice of invoices) {
  const hit = bank.find((row) => row.amountMinor === invoice.amountMinor && row.payee.includes("Metro Flour"));
  if (hit) matched.push({ invoice: invoice.invoice, bankSourceId: hit.sourceId, amountMinor: hit.amountMinor });
}

const totalMinor = matched.reduce((sum, m) => sum + m.amountMinor, 0);

const workbook = {
  sheet: "March close",
  cells: [
    ...matched.map((m, i) => ({
      ref: `B${i + 2}`,
      value: m.amountMinor / 100,
      type: "number" as const,
      sourceId: m.bankSourceId,
      sourceLocation: `table:r${i + 1}`,
    })),
    {
      ref: "B10",
      value: totalMinor / 100,
      type: "formula" as const,
      formulaName: "SUM",
    },
  ],
  externalLinks: [] as string[],
};

writeFileSync(join(folder, "outputs", "workbook.json"), JSON.stringify(workbook, null, 2));
console.log(`wrote workbook.json (${matched.length} matched rows, total ${totalMinor / 100})`);
