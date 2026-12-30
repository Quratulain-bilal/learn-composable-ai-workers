/**
 * Approvals that wait for a named reviewer through a signed, expiring link.
 * Nothing runs while it waits: the link is pure data. Approve, reject and
 * expiry are the only three outcomes, and a rejection changes nothing.
 *
 * Signing is HMAC-SHA256 over the payload with a server-held secret. The
 * secret never appears in a link, a log or a tool argument. Comparison is
 * constant-time (step 24 SEC-09).
 */

import { timingSafeEqual } from "node:crypto";

export type ApprovalOutcome = "approved" | "rejected" | "expired" | "pending";

export interface ApprovalRequest {
  matterId: string;
  companyId: string;
  reviewerId: string;
  /** What the reviewer is being asked to allow, one line. */
  summary: string;
  /** ISO instant; the link refuses after this. */
  expiresAt: string;
}

export interface ApprovalToken {
  matterId: string;
  companyId: string;
  reviewerId: string;
  expiresAt: string;
  /** Hex HMAC over the fields above. */
  sig: string;
}

export type ApprovalResult =
  | { status: "approved"; matterId: string }
  | { status: "rejected"; matterId: string }
  | { status: "expired"; matterId: string }
  | { status: "pending"; matterId: string; expiresAt: string }
  | { status: "invalid"; reason: string };

const encoder = new TextEncoder();

function toHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmac(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return toHex(sig);
}

function payloadLine(t: Omit<ApprovalToken, "sig">): string {
  return [t.matterId, t.companyId, t.reviewerId, t.expiresAt].join("|");
}

/** Mint a signed link payload for the named reviewer. Never logs the secret. */
export async function mintApproval(
  secret: string,
  request: ApprovalRequest,
): Promise<ApprovalToken> {
  const base = {
    matterId: request.matterId,
    companyId: request.companyId,
    reviewerId: request.reviewerId,
    expiresAt: request.expiresAt,
  };
  const sig = await hmac(secret, payloadLine(base));
  return { ...base, sig };
}

/** Serialise for a URL query or path segment. */
export function encodeToken(token: ApprovalToken): string {
  return btoa(JSON.stringify(token));
}

export function decodeToken(encoded: string): ApprovalToken | null {
  try {
    const parsed = JSON.parse(atob(encoded)) as ApprovalToken;
    if (
      typeof parsed.matterId !== "string" ||
      typeof parsed.companyId !== "string" ||
      typeof parsed.reviewerId !== "string" ||
      typeof parsed.expiresAt !== "string" ||
      typeof parsed.sig !== "string"
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Resolve what a link means right now: signature first, then expiry.
 * An expired link is refused even when the signature is perfect.
 * `now` is injectable so a test can move time without sleeping.
 */
export async function resolveApproval(
  secret: string,
  token: ApprovalToken,
  now: Date = new Date(),
): Promise<ApprovalResult> {
  if (!secret) {
    return { status: "invalid", reason: "Approval secret is not configured." };
  }
  const expected = await hmac(secret, payloadLine(token));
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(token.sig, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { status: "invalid", reason: "The signature does not match this link." };
  }
  if (now.getTime() > Date.parse(token.expiresAt)) {
    return { status: "expired", matterId: token.matterId };
  }
  return { status: "pending", matterId: token.matterId, expiresAt: token.expiresAt };
}

/**
 * The reviewer's act. A rejection records the rejection and changes nothing
 * else: no entries post, no period closes. An approval of an already-expired
 * link is refused the same way as opening it.
 */
export async function actOnApproval(
  secret: string,
  token: ApprovalToken,
  action: "approve" | "reject",
  now: Date = new Date(),
): Promise<ApprovalResult> {
  const resolved = await resolveApproval(secret, token, now);
  if (resolved.status === "invalid" || resolved.status === "expired") {
    return resolved;
  }
  if (action === "approve") {
    return { status: "approved", matterId: token.matterId };
  }
  return { status: "rejected", matterId: token.matterId };
}

/** In-memory approval store for the slice; Neon replaces it after step 20. */
export class ApprovalStore {
  private readonly states = new Map<string, ApprovalOutcome>();

  begin(matterId: string): void {
    if (!this.states.has(matterId)) {
      this.states.set(matterId, "pending");
    }
  }

  /** Apply the reviewer's act; a rejection is final and changes nothing. */
  apply(matterId: string, result: ApprovalResult): ApprovalOutcome {
    const current = this.states.get(matterId) ?? "pending";
    if (current === "approved" || current === "rejected") return current;
    if (result.status === "approved") {
      this.states.set(matterId, "approved");
      return "approved";
    }
    if (result.status === "rejected") {
      this.states.set(matterId, "rejected");
      return "rejected";
    }
    if (result.status === "expired") {
      this.states.set(matterId, "expired");
      return "expired";
    }
    return this.states.get(matterId) ?? "pending";
  }

  status(matterId: string): ApprovalOutcome {
    return this.states.get(matterId) ?? "pending";
  }
}
