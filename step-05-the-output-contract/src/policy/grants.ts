/**
 * Standing grants (step 11): the one class Nadia may pre-approve - a
 * code-templated reminder to a supplier already in the record. A grant is her
 * earlier approval, not new authority: every use re-checks fresh sources, the
 * version is checked at the claim and again just before the send, and the
 * send is written as intent first, then outcome - never "sent" when it is
 * only "unknown".
 */
import { z } from "zod";

export const GRANT_CLASSES = ["supplier-reminder"] as const;
export type GrantClass = (typeof GRANT_CLASSES)[number];

/** Freshness of the bank feed, by its own as-of timestamp: hours, not a day. */
export const AS_OF_WINDOW_MS = 3 * 60 * 60 * 1000;
export const MAX_REMINDERS_PER_DAY = 5;
export const GRANT_TTL_DAYS = 30;

export interface SupplierRecord {
  readonly supplier: string;
  readonly address: string;
  /** Set when Nadia confirmed the record herself; mail can never set it. */
  readonly confirmedByOwnerAt: string;
}

export interface StandingGrant {
  readonly grantId: string;
  readonly orgId: string;
  readonly dutyId: "chase-missing";
  readonly cls: GrantClass;
  readonly templateHash: string;
  readonly supplier: string;
  readonly address: string;
  readonly version: number;
  readonly createdAt: string;
  readonly expiresAt: string;
  readonly revokedAt?: string;
}

export interface GrantIntent {
  readonly intentId: string;
  readonly orgId: string;
  readonly grantId: string;
  readonly grantVersion: number;
  readonly invoiceId: string;
  readonly templateHash: string;
  readonly filled: Record<string, string>;
  readonly sourceIds: Record<string, string>;
  readonly idempotencyKey: string;
  readonly checkResult: string;
  readonly detectedAt: string;
}

export type UseOutcome =
  | { readonly ok: true; readonly intent: GrantIntent; readonly message: string }
  | { readonly ok: false; readonly reason: string; readonly notice?: string };

export interface UseEvidence {
  readonly invoiceId: string;
  readonly dueDate: string;
  /** The feed's own as-of timestamp - what it covers, not when we fetched it. */
  readonly bankFeedAsOf: string;
  readonly sources: ReadonlyArray<{ sourceId: string; amountMinor: number; live: boolean }>;
  readonly conflict?: boolean;
  /** The supplier address as the record holds it right now. */
  readonly recipientAddress: string;
  readonly now: string;
}

const NAME_ALLOWED = /^[\p{L}\p{N} .,&'()/-]+$/u;
const NAME_CAP = 60;

function normalizeName(raw: string): string | null {
  const oneLine = raw.replace(/[\r\n\t\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
  if (oneLine.length === 0 || oneLine.length > NAME_CAP) return null;
  if (!NAME_ALLOWED.test(oneLine)) return null;
  return oneLine;
}

function escapeText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * The reminder as code writes it: the template is code's, the supplier's name
 * comes from Nadia's confirmed record (never the mail), is normalized and
 * escaped, and every field sits in its own slot - it can never become a line
 * of the template.
 */
export function fillReminderTemplate(input: {
  supplierRecord: SupplierRecord;
  invoiceRef: string;
  dueDate: string;
  amountText: string;
}): { ok: true; message: string; supplierName: string } | { ok: false; reason: string } {
  const name = normalizeName(input.supplierRecord.supplier);
  if (name === null) {
    return {
      ok: false,
      reason: "the supplier's name is not a shape a reminder can carry - a person checks before it sends",
    };
  }
  const template = [
    "Assalam o alaikum,",
    "",
    `Hamari records ke mutabiq invoice ${input.invoiceRef} (${input.amountText}) ki due date ${input.dueDate} thi.`,
    "Agar aap ne pehle ada kar di ho to is ko nazar andaz karein aur humein bata dein.",
    "Koi payment is message se nahi hui hai; ye sirf ek yaad-dehani hai.",
    "",
    "-- ",
    "Sunrise Bakery ka automated assistant, Ledger Desk ki taraf se",
  ].join("\n");
  return { ok: true, message: `${escapeText(name)} ke liye:\n${template}`, supplierName: name };
}

export class GrantBook {
  private readonly grants = new Map<string, StandingGrant>();
  private readonly intents = new Map<string, GrantIntent>();
  private readonly outcomes = new Map<string, { outcome: "sent" | "failed" | "unknown"; providerMessageId?: string; at: string }>();
  private readonly perInvoice = new Map<string, number>();
  private readonly perDay = new Map<string, number>();
  private readonly notices = new Set<string>();

  /** The grant build stays off until Nadia reviews the OUTCOME change. */
  constructor(private readonly outcomeReviewed: boolean) {}

  create(input: {
    grantId: string;
    orgId: string;
    by: { orgId: string; role: "owner" | "accountant" | "viewer"; verified: boolean };
    supplierRecord: SupplierRecord;
    templateHash: string;
    now: string;
  }): StandingGrant {
    if (input.by.orgId !== input.orgId) throw new Error("tenant mismatch");
    if (input.by.role !== "owner" || !input.by.verified) {
      throw new Error("only the owner's verified identity creates a grant");
    }
    const grant: StandingGrant = {
      grantId: input.grantId,
      orgId: input.orgId,
      dutyId: "chase-missing",
      cls: "supplier-reminder",
      templateHash: input.templateHash,
      supplier: input.supplierRecord.supplier,
      address: input.supplierRecord.address,
      version: 1,
      createdAt: input.now,
      expiresAt: new Date(Date.parse(input.now) + GRANT_TTL_DAYS * 86_400_000).toISOString(),
    };
    this.grants.set(`${input.orgId}\u0000${grant.grantId}`, grant);
    return grant;
  }

  get(orgId: string, grantId: string): StandingGrant | null {
    const row = this.grants.get(`${orgId}\u0000${grantId}`);
    return row ? structuredClone(row) : null;
  }

  /** A revoke is a version bump: every check after it sees the new version. */
  revoke(input: { orgId: string; grantId: string; by: { role: string; verified: boolean }; now: string }): StandingGrant {
    if (input.by.role !== "owner" || !input.by.verified) {
      throw new Error("only the owner's verified identity revokes a grant");
    }
    const key = `${input.orgId}\u0000${input.grantId}`;
    const row = this.grants.get(key);
    if (!row) throw new Error("no such grant for this tenant");
    const next = { ...row, version: row.version + 1, revokedAt: input.now };
    this.grants.set(key, next);
    return structuredClone(next);
  }

  private claim(grant: StandingGrant, invoiceId: string, now: string): void {
    this.perInvoice.set(`${grant.orgId}\u0000${invoiceId}`, 1);
    const day = `${grant.orgId}\u0000${now.slice(0, 10)}`;
    this.perDay.set(day, (this.perDay.get(day) ?? 0) + 1);
  }

  private noticeOnce(orgId: string, day: string, what: string): string | undefined {
    const key = `${orgId}\u0000${day}\u0000${what}`;
    if (this.notices.has(key)) return undefined;
    this.notices.add(key);
    return what;
  }

  /**
   * Claim a use. Everything is re-checked here against fresh sources; any
   * failed check means no reminder and Nadia is told the same day - silence
   * never means "all fine".
   */
  requestUse(input: {
    orgId: string;
    grantId: string;
    evidence: UseEvidence;
    templateHashNow: string;
    supplierRecord: SupplierRecord;
  }): UseOutcome {
    const day = input.evidence.now.slice(0, 10);
    if (!this.outcomeReviewed) {
      return { ok: false, reason: "the grant build is off until Nadia reviews the outcome change" };
    }
    const grant = this.grants.get(`${input.orgId}\u0000${input.grantId}`);
    if (!grant) return { ok: false, reason: "no such grant for this tenant" };
    if (grant.revokedAt !== undefined) return { ok: false, reason: "the grant is revoked" };
    if (Date.parse(input.evidence.now) >= Date.parse(grant.expiresAt)) {
      return { ok: false, reason: "the grant is expired" };
    }
    if (grant.templateHash !== input.templateHashNow) {
      return { ok: false, reason: "the template changed: the grant is stale" };
    }
    if (grant.address !== input.evidence.recipientAddress) {
      return { ok: false, reason: "the supplier's address changed since the grant: suspended" };
    }

    const e = input.evidence;
    const asOf = Date.parse(e.bankFeedAsOf);
    if (
      Number.isNaN(asOf) ||
      Date.parse(e.now) - asOf > AS_OF_WINDOW_MS
    ) {
      return {
        ok: false,
        reason: "the bank feed is late: its as-of time is outside the freshness window",
        ...(this.noticeOnce(input.orgId, day, "feed late hai, reminder ruka hua hai") !== undefined
          ? { notice: "feed late hai, reminder ruka hua hai" }
          : {}),
      };
    }
    if (asOf <= Date.parse(e.dueDate)) {
      return { ok: false, reason: "the feed cannot show a payment after the due date yet" };
    }
    if (e.sources.some((s) => !s.live)) {
      return { ok: false, reason: "a source is down: the grant is suspended until it is back" };
    }
    if (e.conflict) {
      return { ok: false, reason: "the sources disagree on the amount: no reminder on a conflict" };
    }
    const amounts = e.sources.map((s) => s.amountMinor);
    const matching = amounts.filter((a) => amounts.filter((b) => b === a).length >= 2);
    const [matchedAmount] = matching;
    if (matching.length < 2 || matchedAmount === undefined) {
      return { ok: false, reason: "the amount is not equal in at least two sources" };
    }

    if (this.perInvoice.get(`${input.orgId}\u0000${e.invoiceId}`)) {
      return { ok: false, reason: "this invoice already had its one reminder: the next needs an approval" };
    }
    const dayKey = `${input.orgId}\u0000${day}`;
    const usedToday = this.perDay.get(dayKey) ?? 0;
    if (usedToday >= MAX_REMINDERS_PER_DAY) {
      const notice = this.noticeOnce(
        input.orgId,
        day,
        `aaj ke ${MAX_REMINDERS_PER_DAY} reminders ho gaye, ye rok kar rakhe gaye hain`,
      );
      return { ok: false, reason: "the daily cap is reached", ...(notice ? { notice } : {}) };
    }

    const filled = fillReminderTemplate({
      supplierRecord: input.supplierRecord,
      invoiceRef: e.invoiceId,
      dueDate: e.dueDate,
      amountText: `${(matchedAmount / 100).toFixed(2)}`,
    });
    if (!filled.ok) return { ok: false, reason: filled.reason };

    this.claim(grant, e.invoiceId, e.now);
    const mainSource = e.sources.find((s) => s.amountMinor === matchedAmount);
    const intent: GrantIntent = {
      intentId: `intent-${this.intents.size + 1}`,
      orgId: input.orgId,
      grantId: grant.grantId,
      grantVersion: grant.version,
      invoiceId: e.invoiceId,
      templateHash: grant.templateHash,
      filled: { invoice: e.invoiceId, dueDate: e.dueDate, amount: String(matchedAmount), supplier: filled.supplierName },
      sourceIds: {
        invoice: e.invoiceId,
        dueDate: e.dueDate,
        amount: mainSource?.sourceId ?? "",
        supplier: "supplier-record",
      },
      idempotencyKey: `${grant.grantId}:${e.invoiceId}:${grant.version}`,
      checkResult: "open; as-of fresh and after due; 2 sources match; no conflict; sources live; address unchanged",
      detectedAt: e.now,
    };
    return { ok: true, intent, message: filled.message };
  }

  /**
   * Commit the intent just before the send: the grant version is checked
   * again here, in the same step the intent becomes durable.
   */
  commitIntent(intent: GrantIntent, input: { orgId: string; now: string }): { ok: boolean; reason?: string } {
    const grant = this.grants.get(`${input.orgId}\u0000${intent.grantId}`);
    if (!grant) throw new Error("no such grant for this tenant");
    if (grant.version !== intent.grantVersion) {
      return { ok: false, reason: "the grant was revoked between the claim and the intent: nothing is sent" };
    }
    this.intents.set(`${input.orgId}\u0000${intent.intentId}`, intent);
    return { ok: true };
  }

  /** After the send: the outcome, or "unknown" - never a claimed success. */
  completeOutcome(input: {
    orgId: string;
    intentId: string;
    outcome: "sent" | "failed" | "unknown";
    providerMessageId?: string;
    now: string;
  }): void {
    if (!this.intents.has(`${input.orgId}\u0000${input.intentId}`)) {
      throw new Error("an outcome without an intent is impossible: every send has one");
    }
    this.outcomes.set(`${input.orgId}\u0000${input.intentId}`, {
      outcome: input.outcome,
      ...(input.providerMessageId !== undefined ? { providerMessageId: input.providerMessageId } : {}),
      at: input.now,
    });
  }

  /**
   * Crash recovery for one intent: the provider's record decides. Found: the
   * outcome is written. Not found and the window passed: Nadia is told the
   * result is unknown. Never a silent resend.
   */
  recover(input: {
    orgId: string;
    intentId: string;
    providerHasMessage: { messageId: string } | null;
    windowPassed: boolean;
    now: string;
  }): { state: "sent" | "unknown" | "still-waiting"; note?: string } {
    const intent = this.intents.get(`${input.orgId}\u0000${input.intentId}`);
    if (!intent) throw new Error("no such intent for this tenant");
    const outcome = this.outcomes.get(`${input.orgId}\u0000${input.intentId}`);
    if (outcome) return { state: outcome.outcome === "sent" ? "sent" : "unknown" };
    if (input.providerHasMessage) {
      this.completeOutcome({
        orgId: input.orgId,
        intentId: input.intentId,
        outcome: "sent",
        providerMessageId: input.providerHasMessage.messageId,
        now: input.now,
      });
      return { state: "sent" };
    }
    if (input.windowPassed) {
      this.completeOutcome({ orgId: input.orgId, intentId: input.intentId, outcome: "unknown", now: input.now });
      return { state: "unknown", note: "ye reminder gaya ya nahi, pata nahi - Nadia ko batao" };
    }
    return { state: "still-waiting" };
  }
}
