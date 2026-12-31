import type { SqlQuery } from "../dsor/adapters/native-neon";
import type { PlaceholderStore } from "./index.ts";

/**
 * The placeholder mapping on the real database
 * (`migrations/0045_privacy_placeholders.sql`). The mapping is personal data
 * itself: every row carries the company, RLS selects on
 * `app.current_company_id`, and every query also passes the company as a
 * parameter, so a connection that bypasses RLS is still scoped. Rows are kept
 * 7 days (`personal-data-flows.md`) and deleted by `deleteExpiredPlaceholders`.
 */

type SqlRow = Record<string, unknown>;

export class NeonPlaceholderStore implements PlaceholderStore {
  constructor(private readonly query: SqlQuery) {}

  async put(companyId: string, placeholder: string, value: string): Promise<void> {
    await this.query(
      `insert into privacy_placeholders (company_id, placeholder, value)
       values ($1, $2, $3)
       on conflict (company_id, placeholder) do update set value = excluded.value`,
      [companyId, placeholder, value],
    );
  }

  async get(companyId: string, placeholder: string): Promise<string | null> {
    const rows = await this.query<SqlRow>(
      `select value from privacy_placeholders
        where company_id = $1 and placeholder = $2
        order by created_at desc
        limit 1`,
      [companyId, placeholder],
    );
    const row = rows[0];
    return row ? String(row.value) : null;
  }

  /** The deletion scripts erase one company's mapping through this. */
  async deleteForCompany(companyId: string): Promise<number> {
    const rows = await this.query<SqlRow>(
      `delete from privacy_placeholders where company_id = $1 returning id`,
      [companyId],
    );
    return rows.length;
  }
}

/**
 * The retention job: delete mapping rows older than `days` (default 7, the
 * chosen retention). Returns how many rows it deleted.
 */
export async function deleteExpiredPlaceholders(
  query: SqlQuery,
  days = 7,
  now = new Date(),
): Promise<number> {
  const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
  const rows = await query<SqlRow>(
    `delete from privacy_placeholders where created_at < $1::timestamptz returning id`,
    [cutoff],
  );
  return rows.length;
}
