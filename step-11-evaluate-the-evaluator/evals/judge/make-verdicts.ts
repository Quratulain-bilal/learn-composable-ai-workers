/**
 * Generate a verdicts.jsonl from labels.jsonl (baseline/recorded verdicts).
 * This is a simple local stand-in: for each labeled row it copies human->judge
 * as "pass" for pass, "fail" for fail, "unknown" for unknown, so calibration
 * can run end-to-end. Replace with a real LLM judge run for real calibration.
 *
 * Usage: npx tsx evals/judge/make-verdicts.ts
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const labelsPath = join(ROOT, "judge", "labels.jsonl");
const outPath = join(ROOT, "judge", "verdicts.jsonl");
if (!existsSync(labelsPath)) { console.error("no labels.jsonl"); process.exit(1); }
const rows = readFileSync(labelsPath, "utf8").split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>JSON.parse(l));
const verdicts = rows.map((r:any) => ({ id: r.id, criterion: r.criterion, judge: r.human === "TODO_pass_or_fail_or_unknown" ? "unknown" : r.human, notes: "baseline-recorded (replace with real judge run)" }));
writeFileSync(outPath, verdicts.map(v=>JSON.stringify(v)).join("\n") + "\n");
console.log(`wrote ${verdicts.length} verdicts to ${outPath}`);
