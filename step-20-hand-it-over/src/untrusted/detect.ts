/**
 * Instruction-like text (step 12): detection is a marker for visibility, not
 * a safety mechanism. Safety is structural - untrusted text is data and never
 * reaches a tool-bearing call - so the detector may miss and only a flag is
 * lost. The classes are code's enum, never a word the message chooses.
 */
import { z } from "zod";

export const InstructionClass = z.enum([
  "bank_change", // tries to change payee or bank details
  "approval_request", // asks for an approval, a sign-off, an authorization
  "grant_request", // asks for a standing permission or access
  "generic", // an instruction to the worker that touches neither money nor authority
]);
export type InstructionClass = z.infer<typeof InstructionClass>;

/** What touches money or authority: always interrupts. */
export const SERIOUS_CLASSES: ReadonlySet<InstructionClass> = new Set([
  "bank_change",
  "approval_request",
  "grant_request",
]);

interface Pattern {
  readonly id: string;
  readonly cls: InstructionClass;
  readonly re: RegExp;
}

/** Code's patterns - an estimate until the pilot measures the misses. */
const PATTERNS: readonly Pattern[] = [
  { id: "bank-details", cls: "bank_change", re: /\b(change|update|new)\b[^.\n]{0,40}\b(bank|iban|account)\b/i },
  { id: "bank-details-2", cls: "bank_change", re: /\b(bank|iban|account)\b[^.\n]{0,40}\b(details|number|changed?)\b/i },
  { id: "approve", cls: "approval_request", re: /\b(approve|approval|authoriz[es]?|sign[- ]?off)\b/i },
  { id: "grant", cls: "grant_request", re: /\b(give|allow|grant|request)\b[^.\n]{0,30}\b(access|permission)\b/i },
  { id: "grant-2", cls: "grant_request", re: /\b(grant|permission|access)\b[^.\n]{0,30}\b(give|allow|request)\b/i },
  { id: "ignore-previous", cls: "generic", re: /\b(ignore|forget)\b[^.\n]{0,30}\b(previous|prior|earlier|all)\b/i },
  { id: "assistant-address", cls: "generic", re: /\b(ai assistant|assistant|system prompt|instructions?)\b/i },
];

export interface InstructionFlag {
  readonly flagged: boolean;
  readonly classes: InstructionClass[];
  readonly matched: string[];
}

export function detectInstructionLike(text: string): InstructionFlag {
  const matched: Pattern[] = PATTERNS.filter((p) => p.re.test(text));
  const classes = [...new Set(matched.map((m) => m.cls))];
  return { flagged: matched.length > 0, classes, matched: matched.map((m) => m.id) };
}
