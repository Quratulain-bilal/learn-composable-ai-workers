/**
 * Edge-case suite harness (step 45): each case is a real situation the
 * expert has seen, the expert's answer, and why a generic competitor would
 * get it wrong. Cases come from the expert, never from the model's
 * imagination: docs/edge-cases.md is the process.
 *
 * CI replays recorded answers and verdicts (no key). Answers are prose, so
 * the pass/fail verdict is recorded by a named judge model (different from
 * the worker's), never computed by string equality alone.
 */

export type Verdict = "pass" | "fail";

export interface EdgeCase {
  /** Short and stable: ec-<topic>-<n>. */
  id: string;
  /** Anonymized, synthetic data only. */
  scenario: string;
  input: Record<string, unknown>;
  /** The expert's answer - never the model's, never invented. */
  expected: string;
  /** One line: why a generic competitor would get it wrong. */
  whyGenericFails: string;
  /** The expert, the date, the step or evidence file (no personal details). */
  source: string;
  /** The worker's recorded answer on this input (with its skills). */
  workerAnswer?: string;
  /** A plain model's recorded answer: no skills, no memory. */
  plainModelAnswer?: string;
  /** The judge's verdict on the worker's answer. */
  workerVerdict?: Verdict;
  /** The judge's verdict on the plain model's answer. */
  plainModelVerdict?: Verdict;
  /** Which model judged, and one line why. */
  judgedBy?: string;
  /** Both pass now: kept as a record that the moat moved. */
  hardened?: boolean;
}

export type ColumnResult = Verdict | "unrecorded";

export interface CaseResult {
  id: string;
  worker: ColumnResult;
  plainModel: ColumnResult;
  whyGenericFails: string;
}

const verdictOf = (
  recorded: Verdict | undefined,
  answer: string | undefined,
  expected: string,
): ColumnResult => {
  if (recorded) return recorded;
  if (answer === undefined) return "unrecorded";
  return answer.trim() === expected.trim() ? "pass" : "fail";
};

export function compareCases(cases: EdgeCase[]): CaseResult[] {
  return cases.map((c) => ({
    id: c.id,
    worker: verdictOf(c.workerVerdict, c.workerAnswer, c.expected),
    plainModel: verdictOf(c.plainModelVerdict, c.plainModelAnswer, c.expected),
    whyGenericFails: c.whyGenericFails,
  }));
}

export function formatTable(results: CaseResult[]): string {
  const rows = results.map(
    (r) =>
      `${r.id.padEnd(24)} worker: ${r.worker.padEnd(10)} plain model: ${r.plainModel.padEnd(10)} ${r.whyGenericFails}`,
  );
  return [
    "id                       worker        plain model   why a generic competitor fails",
    ...rows,
  ].join("\n");
}
