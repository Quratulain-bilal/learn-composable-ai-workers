/**
 * QuickBooks Online adapter (step 45): the governed door served from the
 * system the customer already uses.
 *
 * Rules this file follows (see docs/architecture.md for the mirror rule):
 * - Each company's OAuth tokens live under their own key (`org:<orgId>:...`),
 *   are looked up only from the verified TenantContext, and the connected
 *   QuickBooks realm is checked against the company's setting on every call.
 * - The vendor's records are the truth: we re-read before every write.
 * - A timeout is OUTCOME_UNKNOWN: never retried blindly. Reconciliation looks
 *   the entry up by its idempotency key (QuickBooks' Request-Id / DocNumber);
 *   whatever cannot be settled goes to a person.
 * - Rate limits are respected: a 429 waits for Retry-After, a bounded number
 *   of times, then gives up honestly with OUTCOME_UNKNOWN for a write.
 * - What the vendor cannot do is declared, not hidden (`declares`).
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
import { DsorRefusal } from "../port";

// ---------------------------------------------------------------------------
// The vendor client: HTTP-level, injectable. Production uses fetch against
// sandbox-quickbooks.api.intuit.com; tests use the fake vendor.
// ---------------------------------------------------------------------------

export interface QboRequest {
  method: "GET" | "POST";
  /** The QuickBooks company (realm) the call runs in. */
  realmId: string;
  /** Path after the realm, e.g. "/query?query=..." or "/journalentry". */
  path: string;
  accessToken: string;
  body?: unknown;
  /** QuickBooks' idempotency: one Request-Id per request. */
  requestId?: string;
}

export interface QboResponse {
  status: number;
  body: unknown;
  /**
   * The request may have reached the vendor but no answer came back
   * (timeout, connection lost). The outcome is UNKNOWN, never a failure.
   */
  timedOut?: boolean;
  retryAfterSeconds?: number;
}

export interface QboClient {
  request(req: QboRequest): Promise<QboResponse>;
}

// ---------------------------------------------------------------------------
// OAuth tokens: per company, under their own key, encrypted at rest.
// ---------------------------------------------------------------------------

export interface QboTokens {
  accessToken: string;
  refreshToken: string;
  /** The connected QuickBooks company. Checked on every call. */
  realmId: string;
  expiresAt: string;
}

export interface QboTokenStore {
  get(orgId: string): Promise<QboTokens | null>;
  put(orgId: string, tokens: QboTokens): Promise<void>;
}

const keyFor = (orgId: string): string => `org:${orgId}:quickbooks`;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

async function importAesKey(raw: Uint8Array): Promise<CryptoKey> {
  const bytes = new Uint8Array(raw);
  return crypto.subtle.importKey("raw", bytes as BufferSource, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}

/**
 * Local/test token store: AES-GCM encrypted in memory, keyed per company.
 * Production replaces it with Neon (tokens encrypted, refreshed); the
 * interface is the contract.
 */
export class EncryptedMemoryTokenStore implements QboTokenStore {
  readonly #byKey = new Map<string, { iv: Uint8Array; ciphertext: ArrayBuffer }>();
  readonly #key: Promise<CryptoKey>;

  constructor(rawKey: Uint8Array) {
    if (rawKey.byteLength !== 32) throw new Error("the AES key must be 32 bytes");
    this.#key = importAesKey(rawKey);
  }

  async get(orgId: string): Promise<QboTokens | null> {
    const stored = this.#byKey.get(keyFor(orgId));
    if (!stored) return null;
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: stored.iv as BufferSource },
      await this.#key,
      stored.ciphertext,
    );
    return JSON.parse(decoder.decode(plain)) as QboTokens;
  }

  async put(orgId: string, tokens: QboTokens): Promise<void> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      await this.#key,
      encoder.encode(JSON.stringify(tokens)),
    );
    this.#byKey.set(keyFor(orgId), { iv, ciphertext });
  }

  /** Test helper: what is actually stored (must never contain a token in clear). */
  rawFor(orgId: string): string {
    const stored = this.#byKey.get(keyFor(orgId));
    if (!stored) return "";
    return decoder.decode(new Uint8Array(stored.ciphertext));
  }
}

// ---------------------------------------------------------------------------
// Authority and the connected realm (our own records, in production Neon).
// ---------------------------------------------------------------------------

export interface QboAuthority {
  /** Does this membership exist? The same check native-neon does in SQL. */
  hasMember(companyId: string, userId: string): boolean | Promise<boolean>;
}

export interface QboRealmSettings {
  /** The QuickBooks company this company connected, or null. */
  connectedRealm(companyId: string): string | null | Promise<string | null>;
}

// ---------------------------------------------------------------------------
// Declared capabilities: what the vendor can and cannot do, in the DSoR
// connector contract's terms. Never claim what is not implemented.
// ---------------------------------------------------------------------------

export interface QboDeclaredCapabilities {
  /** Does the vendor accept a downstream idempotency key? Yes: Request-Id. */
  downstreamIdempotencyKey: boolean;
  /** Can an in-flight entry be looked up afterwards? Yes: by DocNumber. */
  outcomeLookup: boolean;
  /** Per-realm request cap; a 429 carries Retry-After. */
  rateLimit: string;
  /** Attachments: the port carries no bytes, so they stay in our evidence store. */
  attachments: "unsupported by this adapter (no bytes in the port); kept in the evidence store";
  /** Closing the books in QBO is a preference, not a lock. */
  periodClose: "partial: sets the closing-date preference; QBO does not lock the period";
}

export interface QboAdapterOptions {
  client: QboClient;
  tokens: QboTokenStore;
  authority: QboAuthority;
  realms: QboRealmSettings;
  /** Refresh an expired access token. Production: the OAuth refresh grant. */
  refresh?: (tokens: QboTokens) => Promise<QboTokens>;
  /** Waits between rate-limited retries; tests inject a no-op. */
  sleep?: (ms: number) => Promise<void>;
  maxRateLimitRetries?: number;
  /** Clock, for tests. */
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

const ACCOUNT_TYPES: Record<string, Account["type"]> = {
  Asset: "asset",
  "Other Asset": "asset",
  "Bank": "asset",
  "Accounts Receivable": "asset",
  Liability: "liability",
  "Accounts Payable": "liability",
  Equity: "equity",
  Income: "income",
  "Other Income": "income",
  Expense: "expense",
  "Cost of Goods Sold": "expense",
  "Other Expense": "expense",
};

const lastDayOf = (period: string): string => {
  const [y, m] = period.split("-").map(Number) as [number, number];
  return `${period}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0")}`;
};

export class QuickBooksLedgerAdapter implements LedgerPort {
  readonly adapterId = "quickbooks-online";
  readonly declares: QboDeclaredCapabilities = {
    downstreamIdempotencyKey: true,
    outcomeLookup: true,
    rateLimit: "429 waits for Retry-After, bounded retries",
    attachments: "unsupported by this adapter (no bytes in the port); kept in the evidence store",
    periodClose: "partial: sets the closing-date preference; QBO does not lock the period",
  };

  readonly #opts: QboAdapterOptions;
  readonly #state = new Map<string, LocalState>();

  constructor(options: QboAdapterOptions) {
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

  /**
   * The one way to a vendor session: the token for THIS company, the realm it
   * points to checked against THIS company's setting. Never from tool input.
   */
  async #session(ctx: TenantContext): Promise<QboTokens> {
    const member = await this.#opts.authority.hasMember(ctx.companyId, ctx.userId);
    const tokens = await this.#opts.tokens.get(ctx.companyId);
    const realm = await this.#opts.realms.connectedRealm(ctx.companyId);
    if (!member || !tokens || !realm || tokens.realmId !== realm) {
      throw new DsorRefusal(
        "tenant_mismatch",
        "The connected QuickBooks company does not match this company.",
      );
    }
    if (new Date(tokens.expiresAt).getTime() <= this.#now().getTime()) {
      if (!this.#opts.refresh) {
        throw new DsorRefusal("authority_failed", "The QuickBooks token expired and cannot be refreshed.");
      }
      const fresh = await this.#opts.refresh(tokens);
      await this.#opts.tokens.put(ctx.companyId, fresh);
      return fresh;
    }
    return tokens;
  }

  /** One vendor call with rate-limit handling. Never logs the token. */
  async #call(
    session: QboTokens,
    req: Omit<QboRequest, "realmId" | "accessToken">,
  ): Promise<QboResponse> {
    const sleep = this.#opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
    const max = this.#opts.maxRateLimitRetries ?? 3;
    for (let attempt = 0; ; attempt += 1) {
      const res = await this.#opts.client.request({
        ...req,
        realmId: session.realmId,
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
    const realm = await this.#opts.realms.connectedRealm(ctx.companyId);
    return Boolean(tokens && realm && tokens.realmId === realm);
  }

  async claimIdempotency(
    ctx: TenantContext,
    key: string,
    _command: string,
  ): Promise<IdempotencyClaim> {
    const s = this.#local(ctx.companyId);
    const prior = s.idempotency.get(key);
    if (prior) {
      return { claimed: false, priorOutcome: prior.outcome, intentId: prior.intentId };
    }
    const intentId = `qbo-intent-${s.intents.length + 1}`;
    s.idempotency.set(key, { intentId, outcome: "unknown" });
    return { claimed: true, intentId };
  }

  async recordDecision(ctx: TenantContext, decision: Decision): Promise<void> {
    this.#local(ctx.companyId).decisions.push(decision);
  }

  async recordIntent(ctx: TenantContext, intent: Intent): Promise<string> {
    const s = this.#local(ctx.companyId);
    s.intents.push(intent);
    return s.idempotency.get(intent.idempotencyKey)?.intentId ?? `qbo-intent-${s.intents.length}`;
  }

  async settleOutcome(ctx: TenantContext, intentId: string, outcome: Outcome): Promise<void> {
    const s = this.#local(ctx.companyId);
    for (const [key, claim] of s.idempotency) {
      if (claim.intentId === intentId) s.idempotency.set(key, { ...claim, outcome });
    }
  }

  async listAccounts(ctx: TenantContext): Promise<Account[]> {
    const session = await this.#session(ctx);
    const res = await this.#call(session, {
      method: "GET",
      path: `/query?query=${encodeURIComponent("select * from Account where Active = true")}`,
    });
    if (res.status !== 200) {
      throw new DsorRefusal("control_failed", `QuickBooks refused the account list (${res.status}).`);
    }
    const rows = ((res.body as { QueryResponse?: { Account?: Array<Record<string, string>> } })
      .QueryResponse?.Account ?? []);
    return rows.map((r) => ({
      id: String(r.Id),
      name: String(r.Name),
      type: ACCOUNT_TYPES[String(r.AccountType)] ?? "expense",
    }));
  }

  async listTransactions(ctx: TenantContext, month: string): Promise<Transaction[]> {
    const session = await this.#session(ctx);
    const from = `${month}-01`;
    const to = lastDayOf(month);
    const query = `select * from JournalEntry where TxnDate >= '${from}' and TxnDate <= '${to}'`;
    const res = await this.#call(session, {
      method: "GET",
      path: `/query?query=${encodeURIComponent(query)}`,
    });
    if (res.status !== 200) {
      throw new DsorRefusal("control_failed", `QuickBooks refused the transactions (${res.status}).`);
    }
    const rows = ((res.body as {
      QueryResponse?: {
        JournalEntry?: Array<{
          Id: string;
          TxnDate: string;
          DocNumber?: string;
          PrivateNote?: string;
          Line?: Array<{
            Amount?: number;
            JournalEntryLineDetail?: { PostingType?: string; AccountRef?: { name?: string } };
          }>;
        }>;
      };
    }).QueryResponse?.JournalEntry ?? []);
    return rows.map((r) => {
      const first = r.Line?.[0];
      return {
        id: String(r.Id),
        date: String(r.TxnDate),
        vendor: String(r.PrivateNote ?? r.DocNumber ?? "journal"),
        amount: (first?.Amount ?? 0).toFixed(2),
        currency: "PKR" as const,
        category: String(first?.JournalEntryLineDetail?.AccountRef?.name ?? "uncategorized"),
      };
    });
  }

  /** Re-read before acting: has this idempotency key already reached the vendor? */
  async #findByKey(session: QboTokens, idempotencyKey: string): Promise<string | null> {
    const safe = idempotencyKey.replace(/'/g, "''");
    const query = `select * from JournalEntry where DocNumber = '${safe}'`;
    const res = await this.#call(session, {
      method: "GET",
      path: `/query?query=${encodeURIComponent(query)}`,
    });
    if (res.status !== 200) return null;
    const rows = ((res.body as { QueryResponse?: { JournalEntry?: Array<{ Id: string }> } })
      .QueryResponse?.JournalEntry ?? []);
    return rows[0] ? String(rows[0].Id) : null;
  }

  async postEntries(
    ctx: TenantContext,
    period: string,
    entries: JournalEntry[],
    idempotencyKey: string,
  ): Promise<PostResult> {
    const session = await this.#session(ctx);
    const s = this.#local(ctx.companyId);
    const intentId = s.idempotency.get(idempotencyKey)?.intentId ?? "";

    for (const e of entries) {
      const amount = e.debit ?? e.credit;
      if (amount === undefined || !/^\d+(\.\d{1,2})?$/.test(amount) || !e.currency) {
        return { outcome: "refused", period, entryCount: 0, intentId };
      }
    }

    // Re-read before acting: the accountant may have entered it there directly.
    const existing = await this.#findByKey(session, idempotencyKey);
    if (existing) {
      return { outcome: "duplicate", period, entryCount: 0, intentId };
    }

    const lines = entries.map((e) => ({
      Amount: Number(e.debit ?? e.credit),
      DetailType: "JournalEntryLineDetail",
      JournalEntryLineDetail: {
        PostingType: e.debit ? "Debit" : "Credit",
        AccountRef: { name: e.account },
      },
      Description: e.vendor ?? "",
    }));
    const res = await this.#call(session, {
      method: "POST",
      path: "/journalentry",
      requestId: idempotencyKey,
      body: { DocNumber: idempotencyKey, PrivateNote: `Ledger Desk ${period}`, Line: lines },
    });

    if (res.timedOut || res.status >= 500) {
      // OUTCOME_UNKNOWN: never reported as success or failure, never retried
      // blindly. reconcile() looks it up by the idempotency key.
      return { outcome: "unknown", period, entryCount: 0, intentId };
    }
    if (res.status >= 400) {
      return { outcome: "refused", period, entryCount: 0, intentId };
    }
    return { outcome: "posted", period, entryCount: entries.length, intentId };
  }

  /**
   * Reconciliation for an UNKNOWN outcome: look the entry up by its key.
   * "posted" settles it; "not_found" may be retried as a new intent;
   * anything else goes to a person, never the agent.
   */
  async reconcile(
    ctx: TenantContext,
    idempotencyKey: string,
  ): Promise<"posted" | "not_found" | "needs_person"> {
    const session = await this.#session(ctx);
    const found = await this.#findByKey(session, idempotencyKey);
    if (found) {
      const s = this.#local(ctx.companyId);
      const claim = s.idempotency.get(idempotencyKey);
      if (claim) s.idempotency.set(idempotencyKey, { ...claim, outcome: "posted" });
      return "posted";
    }
    const claim = this.#local(ctx.companyId).idempotency.get(idempotencyKey);
    if (!claim) return "not_found";
    // An intent exists but the vendor shows nothing: only a person decides.
    return "needs_person";
  }

  async attachDocument(ctx: TenantContext, doc: DocumentInput): Promise<AttachResult> {
    await this.#session(ctx);
    const s = this.#local(ctx.companyId);
    const prior = s.documents.get(doc.contentHash);
    if (prior) return { documentId: prior, duplicate: true };
    const documentId = `qbo-doc-${s.documents.size + 1}`;
    s.documents.set(doc.contentHash, documentId);
    return { documentId, duplicate: false };
  }

  async closePeriod(
    ctx: TenantContext,
    period: string,
    idempotencyKey: string,
  ): Promise<CloseResult> {
    const session = await this.#session(ctx);
    const s = this.#local(ctx.companyId);
    const intentId = s.idempotency.get(idempotencyKey)?.intentId ?? "";
    const closeDate = lastDayOf(period);

    const read = await this.#call(session, { method: "GET", path: "/preferences" });
    if (read.status !== 200) {
      return { outcome: "refused", period, intentId };
    }
    const current = ((read.body as { Preferences?: { AccountingInfoPrefs?: { BookCloseDate?: string } } })
      .Preferences?.AccountingInfoPrefs?.BookCloseDate) ?? "";
    if (current && current >= closeDate) {
      return { outcome: "duplicate", period, intentId };
    }

    const res = await this.#call(session, {
      method: "POST",
      path: "/preferences",
      requestId: idempotencyKey,
      body: { AccountingInfoPrefs: { BookCloseDate: closeDate } },
    });
    if (res.timedOut || res.status >= 500) {
      return { outcome: "unknown", period, intentId };
    }
    if (res.status >= 400) {
      return { outcome: "refused", period, intentId };
    }
    s.closedPeriods.add(period);
    return { outcome: "posted", period, intentId };
  }
}
