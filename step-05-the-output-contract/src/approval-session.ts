import type { ApprovalToken, ApprovalResult } from "./approval";
import { resolveApproval, actOnApproval } from "./approval";
import type { Session } from "./tenant";

/**
 * Approval links (step 20): the token is only meaningful to the named
 * reviewer who is signed in to the right company. A borrowed link, a
 * different member, or a chat reply never approves.
 */

export type ApprovalSessionError =
  | { kind: "invalid"; reason: string }
  | { kind: "expired"; matterId: string }
  | { kind: "wrong_reviewer"; reason: string }
  | { kind: "wrong_company"; reason: string };

export type ApprovalSessionResult =
  | { ok: true; token: ApprovalToken; resolved: ApprovalResult }
  | { ok: false; error: ApprovalSessionError };

/**
 * Open an approval link for a signed-in session. Signature and expiry are
 * checked first; then the session must be the named reviewer of the same
 * company the link was minted for.
 */
export async function openApprovalForSession(
  secret: string,
  token: ApprovalToken,
  session: Session,
  now: Date = new Date(),
): Promise<ApprovalSessionResult> {
  const resolved = await resolveApproval(secret, token, now);
  if (resolved.status === "invalid") {
    return { ok: false, error: { kind: "invalid", reason: resolved.reason } };
  }
  if (resolved.status === "expired") {
    return {
      ok: false,
      error: { kind: "expired", matterId: resolved.matterId },
    };
  }
  if (!session.userId) {
    return {
      ok: false,
      error: {
        kind: "wrong_reviewer",
        reason: "Sign in as the named reviewer to open this link.",
      },
    };
  }
  if (session.userId !== token.reviewerId) {
    return {
      ok: false,
      error: {
        kind: "wrong_reviewer",
        reason:
          "This link was issued to a different reviewer. Ask them to open it.",
      },
    };
  }
  if (session.activeCompanyId !== token.companyId) {
    return {
      ok: false,
      error: {
        kind: "wrong_company",
        reason: "Sign in to the company this approval belongs to.",
      },
    };
  }
  return { ok: true, token, resolved };
}

/**
 * Approve or reject only after openApprovalForSession succeeds. A chat
 * reply never reaches this function: only a signed-in reviewer session does.
 */
export async function actOnApprovalForSession(
  secret: string,
  token: ApprovalToken,
  session: Session,
  action: "approve" | "reject",
  now: Date = new Date(),
): Promise<ApprovalSessionResult> {
  const opened = await openApprovalForSession(secret, token, session, now);
  if (!opened.ok) return opened;
  const result = await actOnApproval(secret, token, action, now);
  if (result.status === "invalid" || result.status === "expired") {
    if (result.status === "invalid") {
      return { ok: false, error: { kind: "invalid", reason: result.reason } };
    }
    return {
      ok: false,
      error: { kind: "expired", matterId: result.matterId },
    };
  }
  return { ok: true, token, resolved: result };
}
