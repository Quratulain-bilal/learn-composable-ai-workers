/**
 * Renders trace.png for step 15 (the switch) and writes the raw points to
 * traces/step15-switch.json.
 *
 *   node --experimental-transform-types scripts/make-switch-trace.ts
 *
 * The same neutral checkpoint rendered for two providers (one hash, no
 * provider markers), and the port's counters: A allowed builds once, B
 * prohibited is refused before the adapter exists. No model is called.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { serializeCheckpoint, renderCheckpointFor } from "../src/models/checkpoint.ts";
import { decideProvider, newCounters, ProviderPolicy } from "../src/models/provider-policy.ts";
import type { LoadedTask } from "../src/records/types.ts";

const ORG = "org:sunrise-bakery";
const record = {
  task: {
    orgId: ORG,
    taskId: "task:watch-bills:inv:MF-2291",
    dutyId: "watch-bills",
    dutyVersion: 1,
    eventKey: "watch-bills|msg:m1",
    status: "awaiting_decision",
    summary: "s",
    openedAt: "2027-03-03T08:00:00Z",
    updatedAt: "2027-03-03T08:30:00Z",
    restarts: 0,
  },
  revision: {
    orgId: ORG,
    taskId: "task:watch-bills:inv:MF-2291",
    revision: 2,
    options: [
      { id: "opt-1", amountMinor: 8400000, sourceIds: ["doc/mf-2291"], verifiedBy: "code", toolCallId: "tc-123" },
    ],
    rejected: [],
    reason: "free text",
    createdAt: "2027-03-03T08:30:00Z",
  },
  draft: {
    orgId: ORG,
    draftId: "d",
    taskId: "t",
    revision: 2,
    recipient: "r",
    body: "Draft written by A",
    status: "pending",
    createdAt: "2027-03-03T08:30:00Z",
    updatedAt: "2027-03-03T08:30:00Z",
  },
} as unknown as LoadedTask;

const { checkpoint, contentHash } = await serializeCheckpoint(record);
const renderedA = renderCheckpointFor(checkpoint, "frontier-a");
const renderedB = renderCheckpointFor(checkpoint, "frontier-b");

const counters = newCounters();
const policy = ProviderPolicy.parse({
  orgId: ORG,
  allowed: ["frontier-a"],
  prohibited: ["frontier-b"],
  keyRefs: {},
});
let bConstructorRan = false;
decideProvider({ policy, provider: "frontier-a", counters, buildAdapter: () => {} });
decideProvider({
  policy,
  provider: "frontier-b",
  counters,
  buildAdapter: () => {
    bConstructorRan = true;
  },
});

const points = [
  { label: "checkpoint hash (same for both)", value: contentHash.slice(0, 16) },
  { label: "markers in the checkpoint (tc-123, draft)", value: String(/tc-123|Draft written by A/.test(JSON.stringify(checkpoint) + renderedA)) },
  { label: "A allowed: requests built", value: String(counters.requests_built["frontier-a"] ?? 0) },
  { label: "B prohibited: refused before build", value: String(counters.refused_before_build["frontier-b"] ?? 0) },
  { label: "B prohibited: requests built", value: String(counters.requests_built["frontier-b"] ?? 0) },
  { label: "B adapter constructor ran", value: String(bConstructorRan) },
];

mkdirSync("traces", { recursive: true });
writeFileSync(join("traces", "step15-switch.json"), JSON.stringify(points, null, 2) + "\n");

const width = 980;
const rowH = 40;
const top = 100;
const height = top + points.length * rowH + 40;
const rows = points
  .map((p, i) => {
    const y = top + i * rowH;
    const good = p.value === "0" || p.value === "false" || p.value.length > 8;
    return `
    <text x="30" y="${y + 18}" fill="#e2e8f0" font-family="monospace" font-size="12">${p.label}</text>
    <rect x="460" y="${y + 8}" width="120" height="14" rx="3" fill="${good ? "#22c55e" : "#ef4444"}" opacity="0.9"/>
    <text x="600" y="${y + 18}" fill="#94a3b8" font-family="monospace" font-size="11">${p.value}</text>`;
  })
  .join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#020617"/>
  <text x="30" y="34" fill="#e2e8f0" font-family="monospace" font-size="19" font-weight="bold">Step 15 - one neutral checkpoint, a switch, a prohibited provider</text>
  <text x="30" y="56" fill="#64748b" font-family="monospace" font-size="12">raw points: traces/step15-switch.json · no model called</text>
  <text x="30" y="76" fill="#64748b" font-family="monospace" font-size="12">the counters prove the refusal happened before the adapter was built, not just before a log line</text>
  <line x1="30" y1="88" x2="${width - 30}" y2="88" stroke="#1e293b" stroke-width="2"/>
  ${rows}
</svg>`;
await sharp(Buffer.from(svg)).png().toFile("trace.png");
console.log("wrote traces/step15-switch.json and trace.png");
for (const p of points) console.log(p.label, "=", p.value);
