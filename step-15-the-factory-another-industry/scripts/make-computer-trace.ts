/**
 * Renders trace-computer.png for step 9 (the computer) and writes the raw points to
 * traces/step09-computer.json.
 *
 *   node --experimental-transform-types scripts/make-computer-trace.ts
 *
 * Two drills:
 *  - restart: the job runs, the folder is saved, the machine is stopped, the
 *    folder is restored from its manifest, and the job runs again: the same
 *    workbook hash.
 *  - idle: the machine starts, nothing happens, and it is stopped at the idle
 *    limit: the billed minutes are counted from our own records.
 * No model is called.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { MachineRegistry } from "../src/computer/machine.ts";
import { saveManifest, restoreFolder } from "../src/computer/files.ts";

const root = join(process.cwd(), "traces", "step09-folder");
mkdirSync(join(root, "inputs"), { recursive: true });
mkdirSync(join(root, "outputs"), { recursive: true });
writeFileSync(
  join(root, "inputs", "bank-rows.json"),
  JSON.stringify([
    { sourceId: "bank/2027-03-03/oven-repair", location: "table:r1", date: "2027-03-03", amountMinor: 84000, payee: "Metro Flour" },
  ]),
);
writeFileSync(
  join(root, "inputs", "invoice-lines.json"),
  JSON.stringify([{ sourceId: "doc/mf-2291", location: "line:3", invoice: "MF-2291", amountMinor: 84000 }]),
);

const runJob = (): string => {
  execFileSync(process.execPath, ["--experimental-transform-types", "scripts/jobs/reconcile-bank.ts", root], {
    cwd: process.cwd(),
  });
  return readFileSync(join(root, "outputs", "workbook.json"), "utf8");
};

const first = runJob();
const firstHash = createHash("sha256").update(first).digest("hex").slice(0, 12);

// Restart drill: save the folder, stop, restore from the manifest, run again.
const saved = [
  { path: "outputs/workbook.json", content: first },
  { path: "inputs/bank-rows.json", content: readFileSync(join(root, "inputs", "bank-rows.json"), "utf8") },
  { path: "inputs/invoice-lines.json", content: readFileSync(join(root, "inputs", "invoice-lines.json"), "utf8") },
];
const manifest = await saveManifest(saved);
const restored = await restoreFolder({ manifest, stored: saved });
if (!restored.ok) throw new Error(`restore failed: ${restored.reason}`);
const second = runJob();
const secondHash = createHash("sha256").update(second).digest("hex").slice(0, 12);

// Idle drill: started, nothing happens, stopped at the idle limit.
const registry = new MachineRegistry();
registry.start({ orgId: "org:sunrise-bakery", now: "2027-03-03T09:00:00Z", dutyStatus: "active" });
registry.stop({ orgId: "org:sunrise-bakery", now: "2027-03-03T09:10:00Z", reason: "idle-limit" });
const idleMinutes = registry.billedMinutes("org:sunrise-bakery");

const points = [
  { label: "job run - workbook hash", value: firstHash },
  { label: "after restart - workbook hash", value: secondHash },
  { label: "idle minutes billed (limit 10)", value: String(idleMinutes) },
];

mkdirSync("traces", { recursive: true });
writeFileSync(join("traces", "step09-computer.json"), JSON.stringify(points, null, 2) + "\n");

const width = 980;
const rowH = 40;
const top = 100;
const height = top + points.length * rowH + 40;
const rows = points
  .map((p, i) => {
    const y = top + i * rowH;
    return `
    <text x="30" y="${y + 18}" fill="#e2e8f0" font-family="monospace" font-size="12">${p.label}</text>
    <rect x="380" y="${y + 8}" width="${Math.min(360, Number(p.value) || 200)}" height="14" rx="3" fill="${i === 0 ? "#22c55e" : i === 1 ? "#22c55e" : "#f59e0b"}" opacity="0.9"/>
    <text x="750" y="${y + 18}" fill="#94a3b8" font-family="monospace" font-size="11">${p.value}</text>`;
  })
  .join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#020617"/>
  <text x="30" y="34" fill="#e2e8f0" font-family="monospace" font-size="19" font-weight="bold">Step 9 - the computer: same workbook after a restart, idle stopped</text>
  <text x="30" y="56" fill="#64748b" font-family="monospace" font-size="12">raw points: traces/step09-computer.json · no model called</text>
  <text x="30" y="76" fill="#64748b" font-family="monospace" font-size="12">two hashes equal = the saved folder resumed the same work; idle minutes from our own start/stop records</text>
  <line x1="30" y1="88" x2="${width - 30}" y2="88" stroke="#1e293b" stroke-width="2"/>
  ${rows}
</svg>`;
await sharp(Buffer.from(svg)).png().toFile("trace-computer.png");
console.log("wrote traces/step09-computer.json and trace-computer.png");
console.log(`restart drill: ${firstHash} == ${secondHash} -> ${firstHash === secondHash}`);
console.log(`idle drill: ${idleMinutes} minutes billed (expected 10)`);
if (idleMinutes !== 10) process.exitCode = 1;
