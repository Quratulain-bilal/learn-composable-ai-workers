/**
 * The production tenant seam for the record, over Neon's SQL-over-HTTP.
 *
 * The connection string's role bypasses row-level security today (the honest
 * limit `docs/debt-audit.md` D4 names): the wall here is the parameter.
 * Every statement the record makes carries `org_id` as its first parameter,
 * and this wrapper fails closed if a statement ever arrives unscoped - so a
 * later switch to the app role turns the RLS policies on without changing
 * this seam.
 */
import { assertTenant, type TenantQuery, type TenantSql } from "./tenant-sql.ts";
import type { SqlQuery } from "../dsor/adapters/native-neon";

/** Real helper: set the tenant GUC for RLS policies (`app.current_company_id`). */
export async function setTenantConfig(sql: SqlQuery, orgId: string): Promise<void> {
  assertTenant(orgId);
  await sql("select set_config('app.current_company_id', $1, false)", [orgId]);
}

export function neonTenantSql(sql: SqlQuery): TenantSql {
  return async <T>(orgId: string, work: (query: TenantQuery) => Promise<T>): Promise<T> => {
    assertTenant(orgId);
    await setTenantConfig(sql, orgId);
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
