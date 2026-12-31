/**
 * Judge calibration (step 11).
 *
 * Reads human labels (evals/judge/labels.jsonl) and judge verdicts
 * (evals/judge/verdicts.jsonl) and reports per-criterion agreement,
 * false-pass/false-fail rates, and Cohen's kappa.
 *
 * Usage:
 *   npx tsx evals/judge/calibrate.ts
 *
 * Labels are written by a human BEFORE seeing judge verdicts.
 * Each line: {"id","criterion","human","judge?","notes?"} where human/judge are "pass"|"fail"|"unknown".
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

type Verdict = "pass" | "fail" | "unknown";
type Row = { id: string; criterion: string; human: Verdict; judge?: Verdict; notes?: string };

const ROOT = dirname(dirname(fileURLToPath(import.meta.url))); // evals/
const JUDGE = join(ROOT, "judge");

function readJsonl(path: string): Row[] {
  if (!existsSync(path)) return [];
  return readFileSync(path, "utf8").split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => JSON.parse(l) as Row);
}

function kappa(labels: {human: Verdict; judge: Verdict}[]): number {
  const items = labels.filter(x => x.human !== "unknown" && x.judge !== "unknown");
  const n = items.length;
  if (n === 0) return Number.NaN;
  const cats: Verdict[] = ["pass","fail"];
  let po = 0;
  for (const it of items) if (it.human === it.judge) po++;
  po /= n;
  let pe = 0;
  for (const c of cats) {
    const ph = items.filter(x => x.human === c).length / n;
    const pj = items.filter(x => x.judge === c).length / n;
    pe += ph * pj;
  }
  if (pe === 1) return 1;
  return (po - pe) / (1 - pe);
}

function main() {
  const labels = readJsonl(join(JUDGE, "labels.jsonl"));
  const verdicts = readJsonl(join(JUDGE, "verdicts.jsonl"));
  const verdictMap = new Map(verdicts.map(v => [`${v.id}::${v.criterion}`, v.judge ?? "unknown"]));
  const merged = labels.map(l => ({ ...l, judge: (verdictMap.get(`${l.id}::${l.criterion}`) ?? l.judge ?? "unknown") as Verdict }));

  const criteria = [...new Set(merged.map(m => m.criterion))].sort();
  const lines: string[] = [];
  lines.push("# Judge calibration");
  lines.push("");
  lines.push(`Labels: ${labels.length} | Verdicts: ${verdicts.length} | Merged: ${merged.length}`);
  lines.push("");
  lines.push("| criterion | n | agreement | kappa | false-pass | false-fail | unknown(judge) |");
  lines.push("|---|---:|---:|---:|---:|---:|---:|");
  for (const c of criteria) {
    const rows = merged.filter(m => m.criterion === c);
    const comparable = rows.filter(r => r.human !== "unknown" && r.judge !== "unknown");
    const agree = comparable.filter(r => r.human === r.judge).length;
    const n = comparable.length;
    const agreement = n ? agree / n : Number.NaN;
    const k = kappa(rows.map(r => ({human:r.human, judge:r.judge as Verdict})));
    const falsePass = comparable.filter(r => r.human === "fail" && r.judge === "pass").length; // dangerous
    const falseFail = comparable.filter(r => r.human === "pass" && r.judge === "fail").length;
    const unknown = rows.filter(r => r.judge === "unknown").length;
    lines.push(`| ${c} | ${n} | ${Number.isNaN(agreement)?"n/a":agreement.toFixed(2)} | ${Number.isNaN(k)?"n/a":k.toFixed(2)} | ${n? (falsePass/n).toFixed(2):"n/a"} | ${n?(falseFail/n).toFixed(2):"n/a"} | ${unknown} |`);
  }
  const report = lines.join("\n") + "\n";
  writeFileSync(join(JUDGE, "calibration.md"), report);
  console.log(report);
  if (labels.length === 0) {
    console.log("NOTE: No labels found. Human must label outputs in evals/judge/labels.jsonl BEFORE judge verdicts.");
  }
}
main();
