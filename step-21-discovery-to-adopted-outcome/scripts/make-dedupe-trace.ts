/**
 * Renders trace.png for step 6 (a duplicate stopped before any model call)
 * and writes the raw points to traces/step06-dedupe.json.
 *
 *   node --experimental-transform-types scripts/make-dedupe-trace.ts
 *
 * The 08:00 email opens one task and costs one run. The 08:01 email is the
 * same Message-ID: the event key is already held, so nothing runs and no
 * model is called. A routine receipt opens nothing at all. No model is called.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { MemoryRecordStore } from "../src/records/memory-store.ts";
import { MemoryActionKeyStore } from "../src/triggers/action-keys.ts";
import {
  MemoryLeaseStore,
  processQueueMessage,
  QueueMessage,
  type IntakeDeps,
} from "../src/triggers/intake.ts";

const ORG = "org:sunrise-bakery";

interface Point {
  at: string;
  label: string;
  modelCalls: number;
  tasks: number;
}

const points: Point[] = [];
let modelCalls = 0;
let tasks = 0;

const deps: IntakeDeps = {
  lease: new MemoryLeaseStore(),
  records: new MemoryRecordStore(),
  actionKeys: new MemoryActionKeyStore(),
  runDuty: async () => {
    modelCalls += 1;
  },
  notify: () => {},
};

function mail(at: string, messageId: string, subject: string, invoice?: string): QueueMessage {
  return QueueMessage.parse({
    orgId: ORG,
    dutyId: "watch-bills",
    dutyVersion: 1,
    source: "mail",
    deliveredAt: at,
    mail: {
      messageId,
      subject,
      invoices: invoice ? [{ supplier: "Metro Flour", invoiceNumber: invoice }] : [],
    },
  });
}

async function deliver(at: string, label: string, message: QueueMessage): Promise<void> {
  const result = await processQueueMessage(deps, message, at);
  tasks += result.tasksOpened;
  points.push({ at, label: `${label} (${result.status})`, modelCalls, tasks });
}

await deliver(
  "2027-03-03T08:00:00+05:00",
  "08:00 email",
  mail("2027-03-03T08:00:00+05:00", "<mf-0800@metroflour.example.com>", "Invoice MF-2291", "MF-2291"),
);
await deliver(
  "2027-03-03T08:01:00+05:00",
  "08:01 same Message-ID",
  mail("2027-03-03T08:01:00+05:00", "<mf-0800@metroflour.example.com>", "Invoice MF-2291", "MF-2291"),
);
await deliver(
  "2027-03-03T08:01:00+05:00",
  "08:01 routine receipt",
  mail("2027-03-03T08:01:00+05:00", "<receipt-1@supplies.example.com>", "Receipt 1001"),
);

mkdirSync("traces", { recursive: true });
writeFileSync(join("traces", "step06-dedupe.json"), JSON.stringify(points, null, 2) + "\n");

// A small three-row chart: what each delivery added.
const width = 720;
const rowH = 64;
const top = 56;
const height = top + points.length * rowH + 24;
const maxCalls = Math.max(1, ...points.map((p) => p.modelCalls));
const bar = (value: number, max: number): number => Math.round((value / max) * 320);
const rows = points
  .map((p, i) => {
    const y = top + i * rowH;
    return `
    <text x="16" y="${y + 20}" font-family="monospace" font-size="13" fill="#222">${p.label}</text>
    <rect x="16" y="${y + 28}" width="${bar(p.modelCalls, maxCalls)}" height="14" fill="#b45309"/>
    <text x="${16 + bar(p.modelCalls, maxCalls) + 8}" y="${y + 40}" font-family="monospace" font-size="12" fill="#333">model calls ${p.modelCalls}</text>
    <text x="480" y="${y + 40}" font-family="monospace" font-size="12" fill="#333">tasks ${p.tasks}</text>`;
  })
  .join("\n");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <rect width="${width}" height="${height}" fill="#fafaf9"/>
  <text x="16" y="24" font-family="sans-serif" font-size="16" font-weight="bold" fill="#111">Step 6 - a duplicate stops before any model call</text>
  <text x="16" y="42" font-family="sans-serif" font-size="12" fill="#555">Sunrise Bakery, 2027-03-03. Raw points: traces/step06-dedupe.json</text>
  ${rows}
</svg>`;

await sharp(Buffer.from(svg)).png().toFile("trace.png");
console.log("wrote traces/step06-dedupe.json and trace.png");
for (const p of points) console.log(p.at, p.label, `modelCalls=${p.modelCalls}`, `tasks=${p.tasks}`);
