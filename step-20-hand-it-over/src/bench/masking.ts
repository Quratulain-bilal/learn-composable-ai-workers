/**
 * Blind scoring (step 17): outputs become one neutral template before anyone
 * scores them - product names, UI words, signatures and our own enums and IDs
 * removed by script, files named by random codes, the A/B key sealed with its
 * hash committed first. The judge's two swapped verdicts are combined by a
 * fixed table: a disagreement is "inconclusive" (position bias), never a tie.
 */

export function maskOutput(input: {
  text: string;
  productNames: readonly string[];
  uiWords: readonly string[];
  enumTokens?: readonly string[];
}): string {
  let text = input.text;
  for (const name of [...input.productNames].sort((a, b) => b.length - a.length)) {
    text = text.split(name).join("[product]");
  }
  for (const word of input.uiWords) {
    text = text.split(word).join(" ");
  }
  for (const token of input.enumTokens ?? []) {
    text = text.split(token).join("[ref]");
  }
  return text.replace(/\s+/g, " ").trim();
}

/** A leak check before masking is trusted: no product name may survive. */
export function maskingLeaks(input: {
  masked: string;
  productNames: readonly string[];
}): string[] {
  return input.productNames.filter((name) => input.masked.includes(name));
}

/** The sealed key: the mapping's file is sealed and its hash is committed first. */
export async function sealedKey(mapping: { a: string; b: string }): Promise<{
  sealed: string;
  hash: string;
}> {
  const sealed = JSON.stringify(mapping);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sealed));
  const hash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return { sealed, hash };
}

export type Verdict = "A" | "B" | "tie";

/**
 * The fixed table for the two swapped judgments. Anything that is not a
 * consistent verdict (or a tie in both orders) is inconclusive.
 */
export function judgeDecision(aFirst: Verdict, bFirst: Verdict): Verdict | "inconclusive" {
  if (aFirst === "tie" && bFirst === "tie") return "tie";
  if (aFirst === "tie" || bFirst === "tie") return "inconclusive";
  return aFirst === bFirst ? aFirst : "inconclusive";
}

export interface JudgeSummary {
  readonly scored: number;
  readonly inconclusive: number;
  readonly total: number;
  /** Per rubric item: inconclusive beyond 20% turns the judge off there. */
  readonly judgeOffForItem: boolean;
  readonly text: string;
}

export function summariseJudge(cells: ReadonlyArray<{ item: string; aFirst: Verdict; bFirst: Verdict }>): JudgeSummary {
  let inconclusive = 0;
  let scored = 0;
  for (const cell of cells) {
    const decision = judgeDecision(cell.aFirst, cell.bFirst);
    if (decision === "inconclusive") inconclusive += 1;
    else scored += 1;
  }
  const total = cells.length;
  const rate = total > 0 ? inconclusive / total : 0;
  return {
    scored,
    inconclusive,
    total,
    judgeOffForItem: rate > 0.2,
    text: `${scored} of ${total} scored; ${inconclusive} of ${total} inconclusive (position bias)`,
  };
}
