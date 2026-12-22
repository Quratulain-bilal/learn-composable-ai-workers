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

interface CompanyState {
  accounts: Account[];
  transactions: Transaction[];
  /** contentHash → documentId */
  documents: Map<string, string>;
  /** idempotencyKey → claim */
  idempotency: Map<string, { outcome: Outcome; intentId: string }>;
  decisions: Decision[];
  intents: Intent[];
  /** intentId → settled outcome (absent = still unknown) */
  outcomes: Map<string, Outcome>;
  members: Map<string, { userId: string; role: TenantContext["role"] }>;
  closedPeriods: Set<string>;
}

const emptyState = (): CompanyState => ({
  accounts: [
    { id: "acc-cash", name: "Cash", type: "asset" },
    { id: "acc-supplies", name: "Supplies", type: "expense" },
    { id: "acc-sales", name: "Sales", type: "income" },
  ],
  transactions: [],
  documents: new Map(),
  idempotency: new Map(),
  decisions: [],
  intents: [],
  outcomes: new Map(),
  members: new Map(),
  closedPeriods: new Set(),
});

/**
 * In-memory adapter for tests. One state per company, so two companies
 * can never see each other's records.
 */
export class FakeLedgerAdapter implements LedgerPort {
  readonly adapterId = "fake";
  private readonly state = new Map<string, CompanyState>();
  private readonly hasMemberCheck:
    | ((companyId: string, userId: string) => Promise<boolean>)
    | undefined;

  constructor(hasMember?: (companyId: string, userId: string) => Promise<boolean>) {
    this.hasMemberCheck = hasMember;
  }

  /** Test helper: register a member so recheckAuthority can succeed. */
  addMember(companyId: string, userId: string, role: TenantContext["role"]): void {
    this.get(companyId).members.set(userId, { userId, role });
  }

  /** Test helper: seed transactions for a company. */
  seedTransactions(companyId: string, txns: Transaction[]): void {
    this.get(companyId).transactions.push(...txns);
  }

  private get(companyId: string): CompanyState {
    let s = this.state.get(companyId);
    if (!s) {
      s = emptyState();
      this.state.set(companyId, s);
    }
    return s;
  }

  private forCtx(ctx: TenantContext): CompanyState {
    return this.get(ctx.companyId);
  }

  async recheckAuthority(ctx: TenantContext): Promise<boolean> {
    // The live product checks the SAME membership store the tenant module
    // resolved from (one source: a connector token and a web session are
    // recognised alike, and a removed member is refused here). Tests that
    // build their own adapter keep the local member map.
    if (this.hasMemberCheck) {
      return this.hasMemberCheck(ctx.companyId, ctx.userId);
    }
    return this.forCtx(ctx).members.has(ctx.userId);
  }

  async claimIdempotency(
    ctx: TenantContext,
    key: string,
    _command: string,
  ): Promise<IdempotencyClaim> {
    const s = this.forCtx(ctx);
    const prior = s.idempotency.get(key);
    if (prior) {
      return { claimed: false, priorOutcome: prior.outcome, intentId: prior.intentId };
    }
    const intentId = `intent-${s.intents.length + 1}`;
    s.idempotency.set(key, { outcome: "unknown", intentId });
    return { claimed: true, intentId };
  }

  async recordDecision(ctx: TenantContext, decision: Decision): Promise<void> {
    this.forCtx(ctx).decisions.push(decision);
  }

  async recordIntent(ctx: TenantContext, intent: Intent): Promise<string> {
    const s = this.forCtx(ctx);
    s.intents.push(intent);
    const claimed = s.idempotency.get(intent.idempotencyKey);
    const intentId = claimed?.intentId ?? `intent-${s.intents.length}`;
    return intentId;
  }

  async settleOutcome(ctx: TenantContext, intentId: string, outcome: Outcome): Promise<void> {
    const s = this.forCtx(ctx);
    s.outcomes.set(intentId, outcome);
    for (const [key, claim] of s.idempotency) {
      if (claim.intentId === intentId) {
        s.idempotency.set(key, { ...claim, outcome });
      }
    }
  }

  async listAccounts(ctx: TenantContext): Promise<Account[]> {
    return [...this.forCtx(ctx).accounts];
  }

  async listTransactions(ctx: TenantContext, month: string): Promise<Transaction[]> {
    return this.forCtx(ctx).transactions.filter((t) => t.date.startsWith(month));
  }

  async postEntries(
    ctx: TenantContext,
    period: string,
    entries: JournalEntry[],
    idempotencyKey: string,
  ): Promise<PostResult> {
    const s = this.forCtx(ctx);
    const claim = s.idempotency.get(idempotencyKey);
    if (claim && claim.outcome !== "unknown" && claim.outcome !== "posted") {
      return { outcome: claim.outcome, period, entryCount: 0, intentId: claim.intentId };
    }
    if (claim && claim.outcome === "posted") {
      return { outcome: "duplicate", period, entryCount: 0, intentId: claim.intentId };
    }

    // Exact-decimal money: every amount must parse and carry a currency.
    for (const e of entries) {
      const amount = e.debit ?? e.credit;
      if (amount === undefined) {
        return { outcome: "refused", period, entryCount: 0, intentId: claim?.intentId ?? "" };
      }
      if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
        return { outcome: "refused", period, entryCount: 0, intentId: claim?.intentId ?? "" };
      }
      if (!e.currency) {
        return { outcome: "refused", period, entryCount: 0, intentId: claim?.intentId ?? "" };
      }
    }

    const intentId = claim?.intentId ?? `intent-${s.intents.length + 1}`;
    if (claim) {
      claim.outcome = "posted";
    }
    // Persist the lines so listTransactions can show them (and a crash
    // replay can prove nothing was posted twice).
    for (const e of entries) {
      s.transactions.push({
        id: `txn-${s.transactions.length + 1}`,
        date: e.date,
        vendor: e.vendor ?? e.account,
        amount: e.debit ?? e.credit ?? "0.00",
        currency: e.currency,
        category: e.account,
      });
    }
    return { outcome: "posted", period, entryCount: entries.length, intentId };
  }

  async attachDocument(ctx: TenantContext, doc: DocumentInput): Promise<AttachResult> {
    const s = this.forCtx(ctx);
    const prior = s.documents.get(doc.contentHash);
    if (prior) {
      return { documentId: prior, duplicate: true };
    }
    const documentId = `doc-${s.documents.size + 1}`;
    s.documents.set(doc.contentHash, documentId);
    return { documentId, duplicate: false };
  }

  async closePeriod(
    ctx: TenantContext,
    period: string,
    idempotencyKey: string,
  ): Promise<CloseResult> {
    const s = this.forCtx(ctx);
    const claim = s.idempotency.get(idempotencyKey);
    if (s.closedPeriods.has(period)) {
      return { outcome: "duplicate", period, intentId: claim?.intentId ?? "" };
    }
    s.closedPeriods.add(period);
    const intentId = claim?.intentId ?? `intent-${s.intents.length + 1}`;
    if (claim) {
      claim.outcome = "posted";
    }
    return { outcome: "posted", period, intentId };
  }

  // ---- test inspection helpers (not part of the port) ----
  decisionsFor(companyId: string): Decision[] {
    return [...(this.state.get(companyId)?.decisions ?? [])];
  }

  isPeriodClosed(companyId: string, period: string): boolean {
    return this.state.get(companyId)?.closedPeriods.has(period) ?? false;
  }
}
