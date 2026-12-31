/**
 * Approval-link page (step 22): same review bundle as the MCP App face,
 * with `window.__LEDGER_REVIEW_PAYLOAD__` injected only after the signed
 * token passes signature and expiry checks. Customer data never lands in
 * the static shell — only in the per-request response for a valid link.
 */

import { decodeToken, resolveApproval, type ApprovalToken } from "../approval";
import {
  serializeScreenPayload,
  type ReviewItem,
  type ReviewScreenPayload,
} from "./model";

export interface ApprovalPageResult {
  html: string;
  status: number;
  injected: boolean;
}

/** Pull `company:<cid>:close:<yyyy-mm>` period out of a matter id. */
export function periodFromMatterId(matterId: string): string {
  const m = /:close:(\d{4}-\d{2})$/.exec(matterId);
  return m?.[1] ?? matterId;
}

/**
 * Build the screen payload a named reviewer sees behind a valid link.
 * Company and reviewer come from the token (server-minted), never from
 * request input. `canApprove` is true because the token names this person;
 * the API still re-checks role and session on every action.
 */
export function buildApprovalPayload(
  token: ApprovalToken,
  summary?: string,
  items?: ReviewItem[],
): ReviewScreenPayload {
  const period = periodFromMatterId(token.matterId);
  const defaultItems: ReviewItem[] = [
    {
      id: token.matterId,
      prompt: summary ?? `Approve matter ${token.matterId}`,
      suggestion: "Approve",
      reason: "You are the named reviewer on this signed link",
      status: "pending",
    },
  ];
  return {
    period,
    companyName: token.companyId,
    canApprove: true,
    items: items ?? defaultItems,
  };
}

/**
 * Inject payload into the bundle as an inline script the entry already
 * reads (`window.__LEDGER_REVIEW_PAYLOAD__`). `<` is escaped so a value
 * containing `</script>` cannot break out of the tag.
 */
export function injectReviewPayload(
  html: string,
  payload: ReviewScreenPayload,
): string {
  const json = serializeScreenPayload(payload);
  const safe = json.replace(/</g, "\\u003c");
  const snippet = `<script>window.__LEDGER_REVIEW_PAYLOAD__=${safe};</script>`;
  if (html.includes("</body>")) {
    return html.replace("</body>", `${snippet}</body>`);
  }
  return html + snippet;
}

/** Token from `/approval/<enc>` path segment or `?token=` query. */
export function tokenFromApprovalUrl(url: URL): string | null {
  const q = url.searchParams.get("token");
  if (q) return q;
  const prefix = "/approval/";
  if (url.pathname.startsWith(prefix)) {
    const rest = url.pathname.slice(prefix.length);
    if (rest) return decodeURIComponent(rest);
  }
  return null;
}

/**
 * Serve the approval page. No token → bare shell (local preview). Valid
 * token → shell + injected payload. Bad signature → 403. Expired → 410.
 * Never logs the secret or the token.
 */
export async function approvalPageHtml(opts: {
  bundleHtml: string;
  tokenEncoded: string | null;
  secret: string;
  summary?: string;
  items?: ReviewItem[];
  now?: Date;
}): Promise<ApprovalPageResult> {
  if (!opts.tokenEncoded) {
    return { html: opts.bundleHtml, status: 200, injected: false };
  }
  const token = decodeToken(opts.tokenEncoded);
  if (!token) {
    return { html: opts.bundleHtml, status: 400, injected: false };
  }
  if (!opts.secret) {
    return { html: opts.bundleHtml, status: 500, injected: false };
  }
  const resolved = await resolveApproval(opts.secret, token, opts.now);
  if (resolved.status === "invalid") {
    return { html: opts.bundleHtml, status: 403, injected: false };
  }
  if (resolved.status === "expired") {
    return { html: opts.bundleHtml, status: 410, injected: false };
  }
  const payload = buildApprovalPayload(token, opts.summary, opts.items);
  return {
    html: injectReviewPayload(opts.bundleHtml, payload),
    status: 200,
    injected: true,
  };
}
