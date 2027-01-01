/**
 * The production tenant seam for the record, over Neon's SQL-over-HTTP.
 *
 * Every tenant-scoped block runs inside a single transaction (`BEGIN` ... `COMMIT`)
 * with `set_config('app.current_company_id', $1, true)` (transaction-local GUC)
 * AND enforces `params[0] === orgId` (fail-closed if any statement arrives unscoped).
 */
import { assertTenant, type TenantQuery, type TenantSql } from "./tenant-sql.ts";
import type { SqlQuery } from "../dsor/adapters/native-neon";

/** Real helper: set the transaction-local tenant GUC for RLS (`is_local = true`). */
export async function setTenantConfig(sql: SqlQuery, orgId: string): Promise<void> {
  assertTenant(orgId);
  await sql("select set_config('app.current_company_id', $1, true)", [orgId]);
}

export function neonTenantSql(sql: SqlQuery): TenantSql {
  return async <T>(orgId: string, work: (query: TenantQuery) => Promise<T>): Promise<T> => {
    assertTenant(orgId);
    const query = (async (text: string, params: unknown[] = []) => {
      if (params[0] !== orgId) {
        throw new Error(
          `statement not scoped to the tenant: ${text.trim().slice(0, 80)}...`,
        );
      }
      return sql(text, params);
    }) as TenantQuery;
    await sql("begin", []);
    try {
      await setTenantConfig(sql, orgId);
      const result = await work(query);
      await sql("commit", []);
      return result;
    } catch (err) {
      await sql("rollback", []);
      throw err;
    }
  };
}
