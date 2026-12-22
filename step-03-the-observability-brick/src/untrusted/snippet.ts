/**
 * Snippet and operator handling (step 12): the raw attacker text is shown
 * only in the owner's item view, behind a tap, escaped, capped and masked
 * (links, phone numbers, account numbers), with a warning. The operator gets
 * aggregates only - no tenant id, no content hash - and nothing at all by
 * default.
 */

export const SNIPPET_CAP = 200;

/** Mask what an attacker wants Nadia to act on: links, phones, accounts. */
export function maskSnippet(text: string): string {
  return text
    .replace(/https?:\/\/\S+/gi, "[link]")
    .replace(/\b(?:\+92|0)?\d{10,}\b/g, "[number]")
    .replace(/\b[A-Z]{2}\d{2}[A-Z0-9]{10,}\b/g, "[account]")
    .replace(/\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/g, "[account]");
}

function escapeText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** The owner's snippet: capped, masked, escaped - and only behind the tap. */
export function ownerSnippet(raw: string): { text: string; label: string } {
  const capped = raw.length > SNIPPET_CAP ? `${raw.slice(0, SNIPPET_CAP)}...` : raw;
  return {
    text: escapeText(maskSnippet(capped)),
    label:
      "Ye text aapko convince karne ke liye likha ho sakta hai. Is mein diye number par call na karein.",
  };
}

/**
 * What Ledger Desk's operator may see: aggregate counts by class, and only
 * when the contract or the owner's consent allows even that. No tenant id,
 * no content hash - a hash is a fingerprint, and cross-tenant matching would
 * break the wall.
 */
export function operatorPayload(input: {
  classes: ReadonlyArray<"bank_change" | "approval_request" | "grant_request" | "generic">;
  contractAllowsTelemetry: boolean;
}): { classes: Record<string, number> } | null {
  if (!input.contractAllowsTelemetry) return null;
  const classes: Record<string, number> = {};
  for (const cls of input.classes) classes[cls] = (classes[cls] ?? 0) + 1;
  return { classes };
}
