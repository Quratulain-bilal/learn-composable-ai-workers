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

/** The minimal query surface the Neon adapter needs; wired to Neon in step 20. */
export type SqlQuery = <T = Record<string, unknown>>(
  text: string,
  params?: unknown[],
) => Promise<T[]>;

/**
 * The production adapter: the customer's records in Neon, reached only
 * through this port. Every statement is company-scoped by the first
 * parameter (`ctx.companyId`); row-level security is the second line of
 * defence, this filter is the first.
 *
 * A `query` function is injected so tests can supply a fake executor and
 * step 20 can supply the real Neon serverless client without changing
 * this file.
 */
export class NeonLedgerAdapter implements LedgerPort {
  readonly adapterId = "native-neon";
  constructor(private readonly query: SqlQuery) {}

  async recheckAuthority(ctx: TenantContext): Promise<boolean> {
    const rows = await this.query<{ user_id: string }>(
      `SELECT user_id FROM memberships WHERE company_id = $1 AND user_id = $2`,
      [ctx.companyId, ctx.userId],
    );
    return rows.length > 0;
  }

  async claimIdempotency(
    ctx: TenantContext,
    key: string,
    command: string,
  ): Promise<IdempotencyClaim> {
    const rows = await this.query<{ intent_id: string; outcome: string }>(
      `INSERT INTO idempotency_claims (company_id, idempotency_key, command)
       VALUES ($1, $2, $3)
       ON CONFLICT (company_id, idempotency_key) DO NOTHING
       RETURNING intent_id, outcome`,
      [ctx.companyId, key, command],
    );
    if (rows.length > 0) {
      return { claimed: true, intentId: rows[0]?.intent_id ?? "" };
    }
    const prior = await this.query<{ intent_id: string; outcome: string }>(
      `SELECT intent_id, outcome FROM idempotency_claims
       WHERE company_id = $1 AND idempotency_key = $2`,
      [ctx.companyId, key],
    );
    return {
      claimed: false,
      intentId: prior[0]?.intent_id,
      priorOutcome: (prior[0]?.outcome as Outcome) ?? "unknown",
    };
  }

  async recordDecision(ctx: TenantContext, decision: Decision): Promise<void> {
    await this.query(
      `INSERT INTO dsor_decisions (company_id, command, rule_ref, outcome, reason, at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [ctx.companyId, decision.command, decision.ruleRef, decision.outcome, decision.reason, decision.at],
    );
  }

  async recordIntent(ctx: TenantContext, intent: Intent): Promise<string> {
    const rows = await this.query<{ intent_id: string }>(
      `INSERT INTO dsor_intents (company_id, command, idempotency_key, at)
       VALUES ($1, $2, $3, $4)
       RETURNING intent_id`,
      [ctx.companyId, intent.command, intent.idempotencyKey, intent.at],
    );
    return rows[0]?.intent_id ?? "";
  }

  async settleOutcome(ctx: TenantContext, intentId: string, outcome: Outcome): Promise<void> {
    await this.query(
      `UPDATE dsor_intents SET outcome = $3, settled_at = now()
       WHERE company_id = $1 AND intent_id = $2`,
      [ctx.companyId, intentId, outcome],
    );
  }

  async listAccounts(ctx: TenantContext): Promise<Account[]> {
    return this.query<Account>(
      `SELECT id, name, type FROM accounts WHERE company_id = $1 ORDER BY name`,
      [ctx.companyId],
    );
  }

  async listTransactions(ctx: TenantContext, month: string): Promise<Transaction[]> {
    return this.query<Transaction>(
      `SELECT id, date, vendor, amount, currency, category
       FROM transactions WHERE company_id = $1 AND date LIKE $2 || '-%'
       ORDER BY date`,
      [ctx.companyId, month],
    );
  }

  async postEntries(
    ctx: TenantContext,
    period: string,
    entries: JournalEntry[],
    idempotencyKey: string,
  ): Promise<PostResult> {
    // Exact-decimal money: validate before touching the database.
    for (const e of entries) {
      const amount = e.debit ?? e.credit;
      if (amount === undefined || !/^\d+(\.\d{1,2})?$/.test(amount) || !e.currency) {
        return { outcome: "refused", period, entryCount: 0, intentId: "" };
      }
    }
    const rows = await this.query<{ intent_id: string }>(
      `SELECT intent_id FROM idempotency_claims
       WHERE company_id = $1 AND idempotency_key = $2 AND outcome = 'posted'`,
      [ctx.companyId, idempotencyKey],
    );
    if (rows.length > 0) {
      return { outcome: "duplicate", period, entryCount: 0, intentId: rows[0]?.intent_id ?? "" };
    }
    await this.query(
      `INSERT INTO journal_entries (company_id, period, entries, idempotency_key)
       VALUES ($1, $2, $3::jsonb, $4)`,
      [ctx.companyId, period, JSON.stringify(entries), idempotencyKey],
    );
    const intent = await this.query<{ intent_id: string }>(
      `UPDATE idempotency_claims SET outcome = 'posted'
       WHERE company_id = $1 AND idempotency_key = $2
       RETURNING intent_id`,
      [ctx.companyId, idempotencyKey],
    );
    return {
      outcome: "posted",
      period,
      entryCount: entries.length,
      intentId: intent[0]?.intent_id ?? "",
    };
  }

  async attachDocument(ctx: TenantContext, doc: DocumentInput): Promise<AttachResult> {
    const prior = await this.query<{ document_id: string }>(
      `SELECT document_id FROM dsor_documents
       WHERE company_id = $1 AND content_hash = $2`,
      [ctx.companyId, doc.contentHash],
    );
    if (prior.length > 0) {
      return { documentId: prior[0]?.document_id ?? "", duplicate: true };
    }
    const rows = await this.query<{ document_id: string }>(
      `INSERT INTO dsor_documents (company_id, expense_id, content_hash, content_type, bytes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING document_id`,
      [ctx.companyId, doc.expenseId, doc.contentHash, doc.contentType, doc.bytes],
    );
    return { documentId: rows[0]?.document_id ?? "", duplicate: false };
  }

  async closePeriod(
    ctx: TenantContext,
    period: string,
    idempotencyKey: string,
  ): Promise<CloseResult> {
    const rows = await this.query<{ period: string }>(
      `INSERT INTO closed_periods (company_id, period, idempotency_key)
       VALUES ($1, $2, $3)
       ON CONFLICT (company_id, period) DO NOTHING
       RETURNING period`,
      [ctx.companyId, period, idempotencyKey],
    );
    if (rows.length === 0) {
      return { outcome: "duplicate", period, intentId: "" };
    }
    const intent = await this.query<{ intent_id: string }>(
      `UPDATE idempotency_claims SET outcome = 'posted'
       WHERE company_id = $1 AND idempotency_key = $2
       RETURNING intent_id`,
      [ctx.companyId, idempotencyKey],
    );
    return { outcome: "posted", period, intentId: intent[0]?.intent_id ?? "" };
  }
}
