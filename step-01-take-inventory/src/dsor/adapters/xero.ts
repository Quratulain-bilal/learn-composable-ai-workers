/**
 * Xero adapter (step 45): the governed door served from the system the
 * customer already uses.
 *
 * The same rules as the QuickBooks adapter (docs/architecture.md, the mirror
 * rule): each company's OAuth tokens live under their own key
 * (`org:<orgId>:xero`), encrypted, looked up only from the verified
 * TenantContext; the connected Xero organisation (tenant) is checked against
 * the company's setting on every call; the vendor's records are the truth and
 * are re-read before every write; a timeout is OUTCOME_UNKNOWN, reconciled by
 * lookup, settled by a person when the lookup cannot; rate limits are
 * respected; what Xero cannot do is declared, not hidden.
 */

import type {
  Account,
  AttachResult,
  CloseResult,
  Decision,
  DocumentInput,
  IdempotencyClaim,
  Intent,
  JournalEntry,
  LedgerPort,
  Outcome,
  PostResult,
  TenantContext,
  Transaction,
} from "../port";
import { DsorRefusal } from "../port.ts";

// ---------------------------------------------------------------------------
// The vendor client: HTTP-level, injectable (fetch in production, a fake in
// tests).
// ---------------------------------------------------------------------------

export interface XeroRequest {
  method: "GET" | "POST";
  /** The Xero organisation (tenant) the call runs in. */
  tenantId: string;
  /** Path after the API base, e.g. "/api.xro/2.0/Accounts". */
  path: string;
  accessToken: string;
  body?: unknown;
  /** Sent as Idempotency-Key where the endpoint accepts it. */
  idempotencyKey?: string;
}

export interface XeroResponse {
  status: number;
  body: unknown;
  /** The request may have reached Xero but no answer came back. */
  timedOut?: boolean;
  retryAfterSeconds?: number;
}

export interface XeroClient {
  request(req: XeroRequest): Promise<XeroResponse>;
}

// ---------------------------------------------------------------------------
// OAuth tokens: per company, under their own key, encrypted at rest.
// ---------------------------------------------------------------------------

export interface XeroTokens {
  accessToken: string;
  refreshToken?: string;
  /** The connected Xero organisation. Checked on every call. */
  tenantId: string;
  expiresAt: string;
}

export interface XeroTokenStore {
  get(orgId: string): Promise<XeroTokens | null>;
  put(orgId: string, tokens: XeroTokens): Promise<void>;
}

const keyFor = (orgId: string): string => `org:${orgId}:xero`;
const enc = new TextEncoder();
const dec = new TextDecoder();

export class EncryptedMemoryXeroTokenStore implements XeroTokenStore {
  readonly #rows = new Map<string, { iv: Uint8Array; data: ArrayBuffer }>();
  readonly #key: Promise<CryptoKey>;

  constructor(rawKey: Uint8Array) {
    if (rawKey.byteLength !== 32) throw new Error("the AES key must be 32 bytes");
    const key = new Uint8Array(rawKey);
    this.#key = crypto.subtle.importKey(
      "raw",
      key as BufferSource,
      { name: "AES-GCM" },
      false,
      ["encrypt", "decrypt"],
    );
  }

  async get(orgId: string): Promise<XeroTokens | null> {
    const row = this.#rows.get(keyFor(orgId));
    if (!row) return null;
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: row.iv as BufferSource },
      await this.#key,
      row.data,
    );
    return JSON.parse(dec.decode(plain)) as XeroTokens;
  }

  async put(orgId: string, tokens: XeroTokens): Promise<void> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      await this.#key,
      enc.encode(JSON.stringify(tokens)),
    );
    this.#rows.set(keyFor(orgId), { iv, data });
  }

  /** Test helper: the stored bytes, which must not contain a token in clear. */
  rawFor(orgId: string): string {
    const row = this.#rows.get(keyFor(orgId));
    return row ? dec.decode(new Uint8Array(row.data)) : "";
  }
}

export interface XeroAuthority {
  hasMember(companyId: string, userId: string): boolean | Promise<boolean>;
}

export interface XeroTenantSettings {
  connectedTenant(companyId: string): string | null | Promise<string | null>;
}

// ---------------------------------------------------------------------------
// Declared capabilities: what Xero can and cannot do.
// ---------------------------------------------------------------------------

export interface XeroDeclaredCapabilities {
  /** Xero accepts Idempotency-Key on some endpoints only. */
  downstreamIdempotencyKey: "partial (Idempotency-Key on supported endpoints)";
  /** An entry can be read back (by narration/reference). */
  outcomeLookup: boolean;
  rateLimit: string;
  attachments: string;
  periodClose: string;
}

export interface XeroAdapterOptions {
  client: XeroClient;
  tokens: XeroTokenStore;
  authority: XeroAuthority;
  tenants: XeroTenantSettings;
  refresh?: (tokens: XeroTokens) => Promise<XeroTokens>;
  sleep?: (ms: number) => Promise<void>;
  maxRateLimitRetries?: number;
  now?: () => Date;
}

interface LocalState {
  decisions: Decision[];
  intents: Intent[];
  idempotency: Map<string, { intentId: string; outcome: Outcome }>;
  documents: Map<string, string>;
  closedPeriods: Set<string>;
}

const localState = (): LocalState => ({
  decisions: [],
  intents: [],
  idempotency: new Map(),
  documents: new Map(),
  closedPeriods: new Set(),
});

const XERO_TYPES: Record<string, Account["type"]> = {
  BANK: "asset",
  ASSET: "asset",
  CURRENT: "asset",
  FIXED: "asset",
  INVENTORY: "asset",
  PREPAYMENT: "asset",
  LIABILITY: "liability",
  CURRLIAB: "liability",
  TERMLIAB: "liability",
  PAYGLIABILITY: "liability",
  EQUITY: "equity",
  REVENUE: "income",
  SALES: "income",
  EXPENSE: "expense",
  DIRECTCOSTS: "expense",
  OVERHEADS: "expense",
  DEPRECIATN: "expense",
};

export class XeroLedgerAdapter implements LedgerPort {
  readonly adapterId = "xero";
  readonly declares: XeroDeclaredCapabilities = {
    downstreamIdempotencyKey: "partial (Idempotency-Key on supported endpoints)",
    outcomeLookup: true,
    rateLimit: "60 calls/minute and 5,000/day per tenant; a 429 waits for Retry-After, bounded",
    attachments: "unsupported by this adapter (no bytes in the port); kept in the evidence store",
    periodClose: "partial: the close is recorded in Ledger Desk's audit log; Xero's lock dates are not set through this adapter",
  };

  readonly #opts: XeroAdapterOptions;
  readonly #state = new Map<string, LocalState>();

  constructor(options: XeroAdapterOptions) {
    this.#opts = options;
  }

  #local(orgId: string): LocalState {
    let s = this.#state.get(orgId);
    if (!s) {
      s = localState();
      this.#state.set(orgId, s);
    }
    return s;
  }

  #now(): Date {
    return this.#opts.now?.() ?? new Date();
  }

  async #session(ctx: TenantContext): Promise<XeroTokens> {
    const member = await this.#opts.authority.hasMember(ctx.companyId, ctx.userId);
    const tokens = await this.#opts.tokens.get(ctx.companyId);
    const tenant = await this.#opts.tenants.connectedTenant(ctx.companyId);
    if (!member || !tokens || !tenant || tokens.tenantId !== tenant) {
      throw new DsorRefusal(
        "tenant_mismatch",
        "The connected Xero organisation does not match this company.",
      );
    }
    if (new Date(tokens.expiresAt).getTime() <= this.#now().getTime()) {
      if (!this.#opts.refresh) {
        throw new DsorRefusal("authority_failed", "The Xero token expired and cannot be refreshed.");
      }
      const fresh = await this.#opts.refresh(tokens);
      await this.#opts.tokens.put(ctx.companyId, fresh);
      return fresh;
    }
    return tokens;
  }

  async #call(
    session: XeroTokens,
    req: Omit<XeroRequest, "tenantId" | "accessToken">,
  ): Promise<XeroResponse> {
    const sleep = this.#opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
    const max = this.#opts.maxRateLimitRetries ?? 3;
    for (let attempt = 0; ; attempt += 1) {
      const res = await this.#opts.client.request({
        ...req,
        tenantId: session.tenantId,
        accessToken: session.accessToken,
      });
      if (res.status !== 429 || attempt >= max) return res;
      await sleep((res.retryAfterSeconds ?? 1) * 1000);
    }
  }

  async recheckAuthority(ctx: TenantContext): Promise<boolean> {
    const member = await this.#opts.authority.hasMember(ctx.companyId, ctx.userId);
    if (!member) return false;
    const tokens = await this.#opts.tokens.get(ctx.companyId);
    const tenant = await this.#opts.tenants.connectedTenant(ctx.companyId);
    return Boolean(tokens && tenant && tokens.tenantId === tenant);
  }

  async claimIdempotency(
    ctx: TenantContext,
    key: string,
    _command: string,
  ): Promise<IdempotencyClaim> {
    const s = this.#local(ctx.companyId);
    const prior = s.idempotency.get(key);
    if (prior) return { claimed: false, priorOutcome: prior.outcome, intentId: prior.intentId };
    const intentId = `xero-intent-${s.intents.length + 1}`;
    s.idempotency.set(key, { intentId, outcome: "unknown" });
    return { claimed: true, intentId };
  }

  async recordDecision(ctx: TenantContext, decision: Decision): Promise<void> {
    this.#local(ctx.companyId).decisions.push(decision);
  }

  async recordIntent(ctx: TenantContext, intent: Intent): Promise<string> {
    const s = this.#local(ctx.companyId);
    s.intents.push(intent);
    return s.idempotency.get(intent.idempotencyKey)?.intentId ?? `xero-intent-${s.intents.length}`;
  }

  async settleOutcome(ctx: TenantContext, intentId: string, outcome: Outcome): Promise<void> {
    const s = this.#local(ctx.companyId);
    for (const [key, claim] of s.idempotency) {
      if (claim.intentId === intentId) s.idempotency.set(key, { ...claim, outcome });
    }
  }

  async listAccounts(ctx: TenantContext): Promise<Account[]> {
    const session = await this.#session(ctx);
    const res = await this.#call(session, { method: "GET", path: "/api.xro/2.0/Accounts" });
    if (res.status !== 200) {
      throw new DsorRefusal("control_failed", `Xero refused the account list (${res.status}).`);
    }
    const rows = ((res.body as { Accounts?: Array<Record<string, string>> }).Accounts ?? []);
    return rows.map((r) => ({
      id: String(r.AccountID ?? r.Code ?? ""),
      name: String(r.Name ?? ""),
      type: XERO_TYPES[String(r.Type)] ?? "expense",
    }));
  }

  async listTransactions(ctx: TenantContext, month: string): Promise<Transaction[]> {
    const session = await this.#session(ctx);
    const res = await this.#call(session, {
      method: "GET",
      path: "/api.xro/2.0/BankTransactions",
    });
    if (res.status !== 200) {
      throw new DsorRefusal("control_failed", `Xero refused the transactions (${res.status}).`);
    }
    const rows = ((res.body as {
      BankTransactions?: Array<{
        BankTransactionID: string;
        Date?: string;
        Contact?: { Name?: string };
        Total?: number;
        CurrencyCode?: string;
        Type?: string;
        LineItems?: Array<{ Description?: string; AccountCode?: string }>;
      }>;
    }).BankTransactions ?? []);
    return rows
      .filter((r) => String(r.Date ?? "").startsWith(month))
      .map((r) => ({
        id: String(r.BankTransactionID),
        date: String(r.Date ?? ""),
        vendor: String(r.Contact?.Name ?? "unknown"),
        amount: (r.Total ?? 0).toFixed(2),
        currency: "PKR" as const,
        category: String(r.LineItems?.[0]?.AccountCode ?? r.Type ?? "uncategorized"),
      }));
  }

  /** Re-read before acting: has this reference already reached Xero? */
  async #findManualJournal(session: XeroTokens, reference: string): Promise<string | null> {
    const res = await this.#call(session, {
      method: "GET",
      path: "/api.xro/2.0/ManualJournals",
    });
    if (res.status !== 200) return null;
    const rows = ((res.body as { ManualJournals?: Array<{ ManualJournalID: string; Narration?: string }> })
      .ManualJournals ?? []);
    return rows.find((r) => r.Narration === reference)?.ManualJournalID ?? null;
  }

  async postEntries(
    ctx: TenantContext,
    period: string,
    entries: JournalEntry[],
    idempotencyKey: string,
  ): Promise<PostResult> {
    const session = await this.#session(ctx);
    const intentId = this.#local(ctx.companyId).idempotency.get(idempotencyKey)?.intentId ?? "";

    for (const e of entries) {
      const amount = e.debit ?? e.credit;
      if (amount === undefined || !/^\d+(\.\d{1,2})?$/.test(amount) || !e.currency) {
        return { outcome: "refused", period, entryCount: 0, intentId };
      }
    }

    const reference = `Ledger Desk ${period} ${idempotencyKey}`.slice(0, 4000);
    const existing = await this.#findManualJournal(session, reference);
    if (existing) return { outcome: "duplicate", period, entryCount: 0, intentId };

    const res = await this.#call(session, {
      method: "POST",
      path: "/api.xro/2.0/ManualJournals",
      idempotencyKey,
      body: {
        ManualJournals: [
          {
            Narration: reference,
            Date: `${period}-01`,
            JournalLines: entries.map((e) => ({
              AccountCode: e.account,
              // Xero requires a non-empty description on every line.
              Description: e.vendor || e.account,
              // Xero: a debit is positive, a credit negative.
              LineAmount: Number(e.debit ?? `-${e.credit ?? "0"}`),
            })),
          },
        ],
      },
    });

    if (res.timedOut || res.status >= 500) {
      return { outcome: "unknown", period, entryCount: 0, intentId };
    }
    if (res.status >= 400) {
      return { outcome: "refused", period, entryCount: 0, intentId };
    }
    return { outcome: "posted", period, entryCount: entries.length, intentId };
  }

  /**
   * Reconcile an UNKNOWN outcome: look the journal up by its reference.
   */
  async reconcile(
    ctx: TenantContext,
    idempotencyKey: string,
    period: string,
  ): Promise<"posted" | "not_found" | "needs_person"> {
    const session = await this.#session(ctx);
    const reference = `Ledger Desk ${period} ${idempotencyKey}`.slice(0, 4000);
    const found = await this.#findManualJournal(session, reference);
    if (found) {
      const s = this.#local(ctx.companyId);
      const claim = s.idempotency.get(idempotencyKey);
      if (claim) s.idempotency.set(idempotencyKey, { ...claim, outcome: "posted" });
      return "posted";
    }
    return this.#local(ctx.companyId).idempotency.has(idempotencyKey) ? "needs_person" : "not_found";
  }

  async attachDocument(ctx: TenantContext, doc: DocumentInput): Promise<AttachResult> {
    await this.#session(ctx);
    const s = this.#local(ctx.companyId);
    const prior = s.documents.get(doc.contentHash);
    if (prior) return { documentId: prior, duplicate: true };
    const documentId = `xero-doc-${s.documents.size + 1}`;
    s.documents.set(doc.contentHash, documentId);
    return { documentId, duplicate: false };
  }

  async closePeriod(
    ctx: TenantContext,
    period: string,
    _idempotencyKey: string,
  ): Promise<CloseResult> {
    await this.#session(ctx);
    const s = this.#local(ctx.companyId);
    const intentId = s.idempotency.get(_idempotencyKey)?.intentId ?? "";
    // Declared gap: Xero's lock dates are not set through this adapter. The
    // close is recorded in our audit log, once per period.
    if (s.closedPeriods.has(period)) return { outcome: "duplicate", period, intentId };
    s.closedPeriods.add(period);
    return { outcome: "posted", period, intentId };
  }
}
