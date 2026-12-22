/**
 * Writes a captured live-qualification payload to disk. The Workers AI live
 * test cannot write project files (the test pool's filesystem stops at
 * /tmp), so it prints one QUAL_JSON line; this script turns that line into
 * the same files scripts/run-qualification.ts writes.
 *
 *   node --experimental-strip-types scripts/import-qualification.ts <captured.txt>
 */
import { readFileSync } from "node:fs";
import { buildPayload, savePayload, type QualificationPayload } from "../evals/qualification-runner.ts";
import type { QualifyOutcome } from "../evals/qualification-runner.ts";

const path = process.argv[2];
if (!path) {
	console.error("usage: node --experimental-strip-types scripts/import-qualification.ts <captured.txt>");
	process.exit(1);
}

const text = readFileSync(path, "utf8");
const line = text.split("\n").find((l) => l.includes("QUAL_JSON:"));
if (!line) {
	console.error("no QUAL_JSON line in the captured output");
	process.exit(1);
}

const json = line.slice(line.indexOf("QUAL_JSON:") + "QUAL_JSON:".length).trim();
const parsed = JSON.parse(json) as {
	date: string;
	outcomes: { outcome: QualifyOutcome; provider: "workers-ai" | "groq"; modelId: string }[];
};

const payload: QualificationPayload = buildPayload(parsed.outcomes, parsed.date);
savePayload(payload);
console.log(`Wrote ${payload.runs.length} run files, ${payload.models.length} model records, ${payload.records.length} records.`);
