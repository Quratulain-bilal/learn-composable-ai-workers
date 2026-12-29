/**
 * The evaluation gate (step 43, book 36.4): what the author cannot game.
 *
 * Code checks first — all must pass or the judge is never called. Then a
 * model check against held-out cases only, by a judge model different from
 * the proposer, against the pass bar written in `docs/learning-rules.md`
 * before the first dream. The gate records a result on the candidate; it
 * never writes memory.
 */

import type { ExperienceRecord, ExperienceStore } from "./experience.js";
import type { Candidate } from "./candidates.js";
import {
  MAX_LESSON_CHARS,
  MIN_INDEPENDENT_ASSIGNMENTS,
  PASS_BAR,
} from "./rules.js";

export { PASS_BAR };

export type HeldOutCase = { id: string; text: string };

export type GateJudge = (input: {
  caseText: string;
  candidateText: string;
}) => Promise<number>;

export type CodeCheck = { name: string; ok: boolean; detail: string };

export type GateResult = {
  passed: boolean;
  stage: "code" | "judge";
  codeChecks: CodeCheck[];
  judgeScores?: number[];
  reasons: string[];
};

export type GateInput = {
  candidate: Pick<Candidate, "id" | "orgId" | "text" | "evidence" | "proposerModel">;
  experience: Pick<ExperienceStore, "get">;
  heldOut: HeldOutCase[];
  proposerModel: string;
  judgeModel: string;
  judge: GateJudge;
};

export async function runGate(input: GateInput): Promise<GateResult> {
  const { candidate, experience, heldOut } = input;

  // The judge must not be the proposer — refuse to run at all.
  if (input.judgeModel === input.proposerModel) {
    throw new Error("gate: the judge model must differ from the proposer model");
  }

  const checks: CodeCheck[] = [];
  const reasons: string[] = [];

  const text = candidate.text.trim();
  checks.push({
    name: "lesson text",
    ok: text.length > 0 && text.length <= MAX_LESSON_CHARS,
    detail: `${text.length} chars (max ${MAX_LESSON_CHARS})`,
  });

  const rows: ExperienceRecord[] = [];
  let missing = 0;
  for (const id of candidate.evidence) {
    const row = await experience.get(candidate.orgId, id);
    if (row) rows.push(row);
    else missing += 1;
  }
  checks.push({
    name: "evidence exists in this company",
    ok: missing === 0 && rows.length > 0,
    detail: `${rows.length} found, ${missing} missing or foreign`,
  });

  const assignments = new Set(rows.map((r) => r.assignmentId));
  checks.push({
    name: "independent assignments",
    ok: assignments.size >= MIN_INDEPENDENT_ASSIGNMENTS,
    detail: `${assignments.size} (need ${MIN_INDEPENDENT_ASSIGNMENTS})`,
  });

  // Held-out only: no evidence case may appear in the gate's own set.
  const heldOutIds = new Set(heldOut.map((h) => h.id));
  const overlap = rows.filter((r) => r.caseId && heldOutIds.has(r.caseId));
  checks.push({
    name: "held-out cases only",
    ok: heldOut.length > 0 && overlap.length === 0,
    detail:
      heldOut.length === 0
        ? "no held-out cases supplied"
        : `${overlap.length} evidence cases also held out`,
  });

  checks.push({
    name: "assignment-run evidence",
    ok: rows.some((r) => r.kind === "assignment-run"),
    detail: `${rows.filter((r) => r.kind === "assignment-run").length} assignment-run rows`,
  });

  const scopeOk = candidate.evidence.length > 0;
  checks.push({
    name: "provenance non-empty",
    ok: scopeOk,
    detail: `${candidate.evidence.length} experience IDs cited`,
  });

  const failed = checks.filter((c) => !c.ok);
  if (failed.length > 0) {
    for (const f of failed) reasons.push(`code check failed: ${f.name} — ${f.detail}`);
    return { passed: false, stage: "code", codeChecks: checks, reasons };
  }

  const scores: number[] = [];
  for (const held of heldOut) {
    scores.push(await input.judge({ caseText: held.text, candidateText: candidate.text }));
  }
  const average = scores.reduce((s, x) => s + x, 0) / (scores.length || 1);
  const lowest = Math.min(...scores);
  const passed = average >= PASS_BAR.judgeMin && lowest >= PASS_BAR.caseMin;
  if (average < PASS_BAR.judgeMin) {
    reasons.push(`judge average ${average.toFixed(2)} below ${PASS_BAR.judgeMin}`);
  }
  if (lowest < PASS_BAR.caseMin) {
    reasons.push(`a held-out case scored ${lowest.toFixed(2)} below ${PASS_BAR.caseMin}`);
  }
  return { passed, stage: "judge", codeChecks: checks, judgeScores: scores, reasons };
}
