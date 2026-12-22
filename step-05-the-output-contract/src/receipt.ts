/**
 * A receipt is data, never instructions. This module hashes the bytes,
 * checks that a vision pass read every field the post needs, detects a
 * receipt seen before, and enforces the approval threshold.
 *
 * Unreadable or missing fields become a question to the owner — the code
 * never invents a vendor, date or amount.
 */

export type Currency = "PKR" | "USD";

export interface ReceiptFields {
  vendor?: string;
  /** YYYY-MM-DD */
  occurredOn?: string;
  /** Exact decimal string, e.g. "4250.00" */
  amount?: string;
  currency?: Currency;
  tax?: string;
}

export type Extraction =
  | { status: "ok"; fields: ReceiptFields }
  | { status: "unreadable"; missing: string[] };

export interface ReceiptInput {
  /** Base64 of the photo or PDF the owner attached. */
  contentBase64: string;
  contentType: "image/jpeg" | "image/png" | "application/pdf";
  /**
   * What the vision pass read. `null` means the file could not be read.
   * Omitted is treated the same as null for a required-field check.
   */
  extracted?: ReceiptFields | null;
}

/** Fields a post cannot be written without. */
export const REQUIRED_FIELDS = ["vendor", "occurredOn", "amount", "currency"] as const;

const DECIMAL = /^\d+(\.\d{1,2})?$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * SHA-256 of the raw bytes, hex. The same file always yields the same
 * hash, which is how a receipt seen before is recognised.
 */
export async function contentHash(contentBase64: string): Promise<string> {
  const bytes = Uint8Array.from(atob(contentBase64), (c) => c.charCodeAt(0));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Validate what the vision pass returned. Anything unreadable or missing
 * is reported as a question — never guessed, never defaulted.
 */
export function readReceipt(extracted: ReceiptFields | null | undefined): Extraction {
  if (!extracted) {
    return { status: "unreadable", missing: [...REQUIRED_FIELDS] };
  }
  const missing: string[] = [];
  if (!extracted.vendor || !extracted.vendor.trim()) missing.push("vendor");
  if (!extracted.occurredOn || !DATE.test(extracted.occurredOn)) missing.push("occurredOn (YYYY-MM-DD)");
  if (!extracted.amount || !DECIMAL.test(extracted.amount)) missing.push("amount (exact decimal)");
  if (!extracted.currency || (extracted.currency !== "PKR" && extracted.currency !== "USD")) {
    missing.push("currency");
  }
  if (missing.length > 0) return { status: "unreadable", missing };
  return {
    status: "ok",
    fields: {
      vendor: extracted.vendor?.trim(),
      occurredOn: extracted.occurredOn,
      amount: extracted.amount,
      currency: extracted.currency,
      tax: extracted.tax,
    },
  };
}

/**
 * Duplicate key: same supplier, date and amount. Two lines with this key
 * are the same expense told twice — flag, do not post twice.
 */
export function duplicateKey(fields: {
  vendor: string;
  occurredOn: string;
  amount: string;
  currency: string;
}): string {
  return [
    fields.vendor.trim().toLowerCase(),
    fields.occurredOn,
    fields.amount,
    fields.currency,
  ].join("|");
}

export interface SeenLine {
  vendor: string;
  /** Date on the books (YYYY-MM-DD), same shape as `occurredOn`. */
  date: string;
  amount: string;
  currency: string;
}

/** True when this expense is already on the books for that month. */
export function isDuplicate(
  fields: { vendor: string; occurredOn: string; amount: string; currency: string },
  seen: readonly SeenLine[],
): boolean {
  const key = duplicateKey({
    vendor: fields.vendor,
    occurredOn: fields.occurredOn,
    amount: fields.amount,
    currency: fields.currency,
  });
  return seen.some((s) => duplicateKey({ ...s, occurredOn: s.date }) === key);
}

/**
 * Approval threshold: at or above this amount the expense waits for the
 * reviewer on a signed link; it is never posted by the worker alone.
 *
 * This is a product constant until the expert approves a KSoR rule for it
 * (no admitted rule sets a number yet). Replace it when `ksor build`
 * admits one, and cite that rule in the decision.
 */
export const APPROVAL_THRESHOLD: Record<Currency, string> = {
  PKR: "10000.00",
  USD: "50.00",
};

/** Exact-decimal compare: a ≥ threshold means the reviewer must sign. */
export function needsApproval(amount: string, currency: Currency): boolean {
  const a = Number(amount);
  const t = Number(APPROVAL_THRESHOLD[currency]);
  if (Number.isNaN(a) || Number.isNaN(t)) return true; // fail closed
  return a >= t;
}

/** One line the owner is asked to fill in; never a guess. */
export function questionFor(missing: string[]): string {
  return `I could not read the receipt completely. What is the ${missing.join(", ")}?`;
}
