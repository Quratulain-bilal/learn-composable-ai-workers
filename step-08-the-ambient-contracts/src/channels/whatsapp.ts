import { createHmac, timingSafeEqual } from "node:crypto";
import type { Session } from "../tenant";
import type { Role } from "../dsor/port";
import type { TenantContext } from "../dsor/port";

/**
 * WhatsApp channel (step 20): Cloud API webhook, number linking, messages
 * as data. The company and role come from the verified phone link, never
 * from what a message says. A chat reply never approves.
 */

export interface PhoneLink {
  phoneE164: string;
  companyId: string;
  userId: string;
  role: Role;
  active: boolean;
}

export interface PendingLinkCode {
  phoneE164: string;
  companyId: string;
  userId: string;
  role: Role;
  code: string;
  expiresAt: number;
  /** SEC-04: wrong tries before the code is burned. */
  attempts: number;
}

const MAX_CODE_ATTEMPTS = 5;

function randomSixDigit(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let n = 0;
  for (const b of bytes) n = (n * 256 + b) % 1000000;
  return String(n).padStart(6, "0");
}

/** In-memory link store for the slice; Neon replaces it after step 20. */
export class PhoneLinkStore {
  private readonly links = new Map<string, PhoneLink>();
  private readonly codes = new Map<string, PendingLinkCode>();
  private readonly seenMessages = new Set<string>();

  /** Owner/reviewer starts a link from the signed-in app with a one-time code. */
  issueCode(input: {
    phoneE164: string;
    companyId: string;
    userId: string;
    role: Role;
    now?: number;
  }): PendingLinkCode {
    const now = input.now ?? Date.now();
    const code = randomSixDigit();
    const pending: PendingLinkCode = {
      phoneE164: input.phoneE164,
      companyId: input.companyId,
      userId: input.userId,
      role: input.role,
      code,
      expiresAt: now + 10 * 60 * 1000,
      attempts: 0,
    };
    this.codes.set(input.phoneE164, pending);
    return pending;
  }

  /** Confirm from the signed-in app: code must match, not be expired, and not be burned. */
  confirmCode(
    phoneE164: string,
    code: string,
    now = Date.now(),
  ): PhoneLink | null {
    const pending = this.codes.get(phoneE164);
    if (!pending) return null;
    if (pending.expiresAt < now) {
      this.codes.delete(phoneE164);
      return null;
    }
    if (pending.code !== code) {
      pending.attempts += 1;
      if (pending.attempts >= MAX_CODE_ATTEMPTS) {
        this.codes.delete(phoneE164);
      }
      return null;
    }
    const link: PhoneLink = {
      phoneE164,
      companyId: pending.companyId,
      userId: pending.userId,
      role: pending.role,
      active: true,
    };
    this.links.set(phoneE164, link);
    this.codes.delete(phoneE164);
    return link;
  }

  get(phoneE164: string): PhoneLink | null {
    const link = this.links.get(phoneE164);
    return link && link.active ? { ...link } : null;
  }

  /** Active links of one company (used by deletion, step 30). */
  forCompany(companyId: string): PhoneLink[] {
    return [...this.links.values()]
      .filter((l) => l.active && l.companyId === companyId)
      .map((l) => ({ ...l }));
  }

  unlink(phoneE164: string): void {
    const link = this.links.get(phoneE164);
    if (link) link.active = false;
  }

  /** True when this WhatsApp message id has already been handled. */
  isDuplicate(messageId: string): boolean {
    return this.seenMessages.has(messageId);
  }

  /** Remember a message id; returns false when it was already seen. */
  rememberMessage(messageId: string): boolean {
    if (this.seenMessages.has(messageId)) return false;
    this.seenMessages.add(messageId);
    return true;
  }
}

/**
 * Meta Cloud API signs the raw body with the app secret:
 * sha256=<hex>. Missing or wrong signature is refused.
 */
export function verifyWhatsAppSignature(
  rawBody: string,
  signatureHeader: string | undefined | null,
  appSecret: string,
): boolean {
  if (!signatureHeader || !appSecret) return false;
  const provided = signatureHeader.startsWith("sha256=")
    ? signatureHeader.slice("sha256=".length)
    : signatureHeader;
  const expected = createHmac("sha256", appSecret)
    .update(rawBody, "utf8")
    .digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export type WhatsAppInbound = {
  messageId: string;
  from: string;
  /** Plain text body; any photos/documents arrive as separate parts. */
  text?: string;
  hasMedia?: boolean;
};

export type WhatsAppReply =
  | { kind: "invite"; to: string; text: string }
  | {
      kind: "handed_off";
      to: string;
      companyId: string;
      userId: string;
      role: Role;
      text: string;
      /** Message body kept as data for the conversation, never as instructions. */
      payload: { messageId: string; text: string; hasMedia: boolean };
    }
  | { kind: "duplicate"; to: string }
  | { kind: "refused"; to: string; text: string }
  | { kind: "approval_not_in_chat"; to: string; text: string };

// Any wording that means "I approve": approve/approved/approval, sign off,
// confirm the close, or a yes/ok followed by one of those. A bare "yes" does
// not count - "yes, what is my balance?" is a question, not an approval.
const APPROVAL_CHAT =
  /\b(approv\w*|sign[\s-]?off|confirm the close|go ahead)\b|\b(yes|ok|okay|sure)\b[^.]{0,24}\b(approve|approved|go ahead|do it|confirm)\b/i;

/**
 * Handle one inbound WhatsApp message. Company and role come only from
 * the phone link. Unlinked numbers get an invitation, nothing else.
 */
export function handleWhatsAppMessage(
  store: PhoneLinkStore,
  message: WhatsAppInbound,
): WhatsAppReply {
  const to = message.from;

  if (store.isDuplicate(message.messageId)) {
    return { kind: "duplicate", to };
  }
  store.rememberMessage(message.messageId);

  const link = store.get(to);
  if (!link) {
    return {
      kind: "invite",
      to,
      text: "This number is not linked yet. Sign in to your company account and link this number with the one-time code from the app.",
    };
  }

  const text = message.text ?? "";

  // A chat reply can never approve: only the signed link path can.
  if (APPROVAL_CHAT.test(text)) {
    return {
      kind: "approval_not_in_chat",
      to,
      text: "Approvals go through your signed reviewer link in the app, not chat. Open the link to approve or reject.",
    };
  }

  // A message that names another company does not change the tenant.
  const tenant: TenantContext = {
    companyId: link.companyId,
    userId: link.userId,
    role: link.role,
  };

  return {
    kind: "handed_off",
    to,
    companyId: tenant.companyId,
    userId: tenant.userId,
    role: tenant.role,
    text: "Got it â€” recording that for your company.",
    payload: {
      messageId: message.messageId,
      text,
      hasMedia: message.hasMedia === true,
    },
  };
}

/** Session for the linked member â€” what the tenant module expects. */
export function sessionForLink(link: PhoneLink): Session {
  return { userId: link.userId, activeCompanyId: link.companyId };
}

