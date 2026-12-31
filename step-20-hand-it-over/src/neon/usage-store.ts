import type { SqlQuery } from "../dsor/adapters/native-neon";
import type { UsageKind, UsageOutcome, UsageRow, UsageStore } from "../usage";

/**
 * Usage rows on the real database (`migrations/0025_usage_rows.sql`, plus
 * `0033` for `duration_ms`). The table's RLS policy selects on
 * `app.current_company_id`; inserts go through the connection as the app
 * role, and the company in every row comes from the verified TenantContext
 * the caller already checked - never from request input, never from the
 * model. `listForCompany` also carries the company as a parameter, so the
 * read is scoped even where the connection bypasses RLS (the honest limit
 * `docs/debt-audit.md` D4 names).
 */

type SqlRow = Record<string, unknown>;

function fromSql(r: SqlRow): UsageRow {
  return {
    correlationId: String(r.correlation_id),
    companyId: String(r.company_id),
    jobId: r.job_id == null ? undefined : String(r.job_id),
    kind: String(r.kind) as UsageKind,
    name: String(r.name),
    model: r.model == null ? undefined : String(r.model),
    tokensIn: Number(r.tokens_in ?? 0),
    tokensOut: Number(r.tokens_out ?? 0),
    // numeric arrives as a string (or a number that fits); money never floats.
    costMicroUsd: String(r.cost_micro_usd ?? "0"),
    reviewMinutes: Number(r.review_minutes ?? 0),
    outcome: String(r.outcome) as UsageOutcome,
    at: String(r.at),
    durationMs: r.duration_ms == null ? undefined : Number(r.duration_ms),
  };
}

const SELECT_COLUMNS = `correlation_id, company_id, job_id, kind, name, model,
       tokens_in, tokens_out, cost_micro_usd, review_minutes, outcome, at, duration_ms`;

export class NeonUsageStore implements UsageStore {
  constructor(private readonly query: SqlQuery) {}

  async put(row: UsageRow): Promise<void> {
    await this.query(
      `insert into usage_rows
         (correlation_id, company_id, job_id, kind, name, model,
          tokens_in, tokens_out, cost_micro_usd, review_minutes, outcome, at, duration_ms)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9::numeric, $10, $11, $12::timestamptz, $13)`,
      [
        row.correlationId,
        row.companyId,
        row.jobId ?? null,
        row.kind,
        row.name,
        row.model ?? null,
        row.tokensIn,
        row.tokensOut,
        row.costMicroUsd,
        row.reviewMinutes,
        row.outcome,
        row.at,
        row.durationMs ?? null,
      ],
    );
  }

  async listForCompany(companyId: string): Promise<UsageRow[]> {
    const rows = await this.query<SqlRow>(
      `select ${SELECT_COLUMNS} from usage_rows
        where company_id = $1
        order by at desc, id desc`,
      [companyId],
    );
    return rows.map(fromSql);
  }

  async listAll(): Promise<UsageRow[]> {
    const rows = await this.query<SqlRow>(
      `select ${SELECT_COLUMNS} from usage_rows order by at desc, id desc`,
    );
    return rows.map(fromSql);
  }

  async listBetween(from: string, to: string): Promise<UsageRow[]> {
    const rows = await this.query<SqlRow>(
      `select ${SELECT_COLUMNS} from usage_rows
        where at >= $1::timestamptz and at < $2::timestamptz
        order by at asc, id asc`,
      [from, to],
    );
    return rows.map(fromSql);
  }
}
