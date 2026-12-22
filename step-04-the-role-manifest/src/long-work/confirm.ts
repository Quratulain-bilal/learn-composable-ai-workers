/**
 * Confirmations (step 23): every irreversible tool asks first.
 * The confirmation context is sealed with HMAC and bound to company,
 * person, tool, arguments and an expiry. Two-call fallback for apps
 * without elicitation; the same seal rides elicitation when available.
 */

import { createHmac, timingSafeEqual } from "node:crypto";

export interface ConfirmBinding {
  companyId: string;
  userId: string;
  tool: string;
  /** Stable hash of the tool arguments the person is confirming. */
  argsHash: string;
  /** ISO timestamp; past this the seal is dead. */
  expiresAt: string;
}

export interface SealedRequestState {
  /** base64url(JSON payload).base64url(hmac) */
  sealed: string;
  confirmationCode: string;
  expiresAt: string;
  /** Echo of the binding so the second call can re-check the code. */
  argsHash: string;
}

export type ConfirmCheck =
  | { ok: true; binding: ConfirmBinding }
  | {
      ok: false;
      reason: "confirmation_invalid" | "confirmation_expired" | "confirmation_mismatch";
      message: string;
    };

const CONFIRM_TTL_MS = 15 * 60 * 1000;

export function hashArgs(args: Record<string, unknown>): string {
  const stable = JSON.stringify(args, Object.keys(args).sort());
  return createHmac("sha256", "args").update(stable).digest("hex").slice(0, 32);
}

function sign(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

/** Short code the person types back (two-call fallback). CSPRNG (SEC-02). */
export function confirmationCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < 6; i += 1) {
    out += alphabet[bytes[i]! % alphabet.length];
  }
  return out;
}

export function sealRequestState(
  secret: string,
  binding: ConfirmBinding,
): SealedRequestState {
  const payload = JSON.stringify(binding);
  const mac = sign(secret, payload);
  const sealed = Buffer.from(payload, "utf8").toString("base64url") + "." + mac;
  // Code is bound into the seal so a second call can prove it matches.
  const code = confirmationCode();
  const codeMac = sign(secret, payload + "|" + code);
  return {
    sealed: sealed + "." + Buffer.from(code, "utf8").toString("base64url") + "." + codeMac,
    confirmationCode: code,
    expiresAt: binding.expiresAt,
    argsHash: binding.argsHash,
  };
}

export function defaultExpiry(now = new Date()): string {
  return new Date(now.getTime() + CONFIRM_TTL_MS).toISOString();
}

/**
 * Verify a presented seal against the live call context.
 * Order: parse → mac → code → expiry → company/person/tool/args binding.
 */
export function verifyRequestState(input: {
  secret: string;
  sealed: string;
  expected: Omit<ConfirmBinding, "expiresAt"> & { expiresAt?: string };
  /** Human-typed code from the first call; checked against the seal. */
  confirmationCode?: string;
  now?: Date;
}): ConfirmCheck {
  const now = input.now ?? new Date();
  const parts = input.sealed.split(".");
  if (parts.length !== 4 || !parts[0] || !parts[1] || !parts[2] || !parts[3]) {
    return {
      ok: false,
      reason: "confirmation_invalid",
      message: "The confirmation is not a sealed requestState.",
    };
  }
  let payload: string;
  try {
    payload = Buffer.from(parts[0], "base64url").toString("utf8");
  } catch {
    return {
      ok: false,
      reason: "confirmation_invalid",
      message: "The confirmation could not be read.",
    };
  }
  const expectedMac = sign(input.secret, payload);
  const a = Buffer.from(parts[1]);
  const b = Buffer.from(expectedMac);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return {
      ok: false,
      reason: "confirmation_invalid",
      message: "The confirmation seal does not match.",
    };
  }
  let code: string;
  try {
    code = Buffer.from(parts[2], "base64url").toString("utf8");
  } catch {
    return {
      ok: false,
      reason: "confirmation_invalid",
      message: "The confirmation code could not be read.",
    };
  }
  if (input.confirmationCode !== undefined && input.confirmationCode !== code) {
    return {
      ok: false,
      reason: "confirmation_mismatch",
      message: "That confirmation code does not match this requestState.",
    };
  }
  const codeMac = sign(input.secret, payload + "|" + code);
  const c = Buffer.from(parts[3]);
  const d = Buffer.from(codeMac);
  if (c.length !== d.length || !timingSafeEqual(c, d)) {
    return {
      ok: false,
      reason: "confirmation_invalid",
      message: "The confirmation code seal does not match.",
    };
  }
  let binding: ConfirmBinding;
  try {
    binding = JSON.parse(payload) as ConfirmBinding;
  } catch {
    return {
      ok: false,
      reason: "confirmation_invalid",
      message: "The confirmation payload is not readable.",
    };
  }
  if (Date.parse(binding.expiresAt) <= now.getTime()) {
    return {
      ok: false,
      reason: "confirmation_expired",
      message: "That confirmation expired. Ask for a new one.",
    };
  }
  if (
    binding.companyId !== input.expected.companyId ||
    binding.userId !== input.expected.userId ||
    binding.tool !== input.expected.tool ||
    binding.argsHash !== input.expected.argsHash
  ) {
    return {
      ok: false,
      reason: "confirmation_mismatch",
      message:
        "That confirmation is for a different person, company or set of arguments.",
    };
  }
  return { ok: true, binding };
}

export interface ConfirmationPrompt {
  needsConfirmation: true;
  question: string;
  confirmationCode: string;
  requestState: string;
  expiresAt: string;
}

export function confirmationPrompt(input: {
  companyId: string;
  period: string;
  tool: string;
  seal: SealedRequestState;
}): ConfirmationPrompt {
  return {
    needsConfirmation: true,
    question:
      `Approve and close ${input.period} for ${input.companyId}? ` +
      `This locks the month. Reply with the confirmation code to continue.`,
    confirmationCode: input.seal.confirmationCode,
    requestState: input.seal.sealed,
    expiresAt: input.seal.expiresAt,
  };
}
