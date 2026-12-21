/**
 * Review screen model (step 22): pure data + text answer + payload budget.
 * No DOM, no network — tests and both faces (MCP App and approval page)
 * share these rules.
 */

export type ReviewItemStatus = "pending" | "accepted" | "corrected";

export interface ReviewItem {
  id: string;
  prompt: string;
  suggestion: string;
  reason: string;
  status: ReviewItemStatus;
  correctedValue?: string;
}

export interface ReviewScreenPayload {
  period: string;
  /** Display only; always filled from the verified session, never tool input. */
  companyName: string;
  /** Whether the signed-in role may see the Approve control. */
  canApprove: boolean;
  items: ReviewItem[];
  draftSavedAt?: string;
}

/** Hard budget for the JSON the host pushes into the sandboxed frame. */
export const SCREEN_PAYLOAD_BUDGET_BYTES = 48 * 1024;

export class ScreenPayloadTooLarge extends Error {
  constructor(
    readonly bytes: number,
    readonly budget: number,
  ) {
    super(
      `Screen payload is ${bytes} bytes, over the ${budget} byte budget. Filter items or page the review.`,
    );
    this.name = "ScreenPayloadTooLarge";
  }
}

export function serializeScreenPayload(payload: ReviewScreenPayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json).byteLength;
  if (bytes > SCREEN_PAYLOAD_BUDGET_BYTES) {
    throw new ScreenPayloadTooLarge(bytes, SCREEN_PAYLOAD_BUDGET_BYTES);
  }
  return json;
}

/**
 * Complete text answer behind the screen: same items, same actions,
 * for hosts that render no UI. Customer data is plain text lines only.
 */
export function buildReviewTextAnswer(payload: ReviewScreenPayload): string {
  const lines: string[] = [];
  lines.push(
    `Close review for ${payload.period} — ${payload.items.length} item(s).` +
      (payload.companyName ? ` Company: ${payload.companyName}.` : ""),
  );
  if (payload.items.length === 0) {
    lines.push("Nothing to review.");
  }
  payload.items.forEach((item, i) => {
    const n = i + 1;
    const value =
      item.status === "corrected" && item.correctedValue !== undefined
        ? ` corrected to: ${item.correctedValue}`
        : "";
    lines.push(
      `${n}. [${item.status}] ${item.id}: ${item.prompt}` +
        ` Suggested: ${item.suggestion}. Reason: ${item.reason}.${value}`,
    );
  });
  lines.push(
    'To accept an item: reply "accept <id>". ' +
      'To correct: "correct <id>: <value>". ' +
      'To submit: "submit review". ' +
      (payload.canApprove
        ? 'To approve and close: "approve close".'
        : "Approving is for the reviewer or owner."),
  );
  if (payload.draftSavedAt) {
    lines.push(`Draft saved at ${payload.draftSavedAt}.`);
  }
  return lines.join("\n");
}

/** Parse a text-only accept/correct/submit command (text answer path). */
export type TextReviewCommand =
  | { kind: "accept"; itemId: string }
  | { kind: "correct"; itemId: string; value: string }
  | { kind: "submit" }
  | { kind: "approve" }
  | null;

export function parseTextReviewCommand(text: string): TextReviewCommand {
  const t = text.trim();
  const accept = /^accept\s+(\S+)$/i.exec(t);
  if (accept?.[1]) return { kind: "accept", itemId: accept[1] };
  const correct = /^correct\s+(\S+):\s*([\s\S]+)$/i.exec(t);
  if (correct?.[1] && correct[2]) {
    return { kind: "correct", itemId: correct[1], value: correct[2].trim() };
  }
  if (/^submit\s+review$/i.test(t)) return { kind: "submit" };
  if (/^approve\s+close$/i.test(t)) return { kind: "approve" };
  return null;
}
