/**
 * The production tenant seam for the record, over Neon's SQL-over-HTTP.
 *
 * The company is set per transaction: the first statement of every unit of
 * work is `set_config('app.current_company_id', ..., true)`, transaction-
 * local, so the row-level security policies (`current_setting` in
 * migrations/0025 and 0031) see the tenant. The query function a deployment
 * passes in must run the whole unit of work inside one transaction, which is
 * what makes `is_local = true` hold for every statement after it.
 *
 * Two walls, not one: the connection string's role may still bypass RLS
 * (the honest limit `docs/debt-audit.md` D4 names), so every statement the
 * record makes also carries `org_id` as its first parameter, and this wrapper
 * fails closed if a statement ever arrives unscoped - so a later switch to
 * the app role turns the RLS policies on without changing this seam.
 */
import { assertTenant, type TenantQuery, type TenantSql } from "./tenant-sql.ts";
import type { SqlQuery } from "../dsor/adapters/native-neon";

/** Set once per transaction, before the first statement of the unit of work. */
export const SET_CURRENT_COMPANY = "SELECT set_config('app.current_company_id', $1, true)";

export function neonTenantSql(sql: SqlQuery): TenantSql {
  return async <T>(orgId: string, work: (query: TenantQuery) => Promise<T>): Promise<T> => {
    assertTenant(orgId);
    await sql(SET_CURRENT_COMPANY, [orgId]);
    const query = (async (text: string, params: unknown[] = []) => {
      if (params[0] !== orgId) {
        throw new Error(
          `statement not scoped to the tenant: ${text.trim().slice(0, 80)}...`,
        );
      }
      return sql(text, params);
    }) as TenantQuery;
    return work(query);
  };
}
