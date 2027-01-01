/**
 * The production tenant seam for the record, over Neon's SQL-over-HTTP.
 *
 * The company is set per transaction: `set_config('app.current_company_id', $1, true)`
 * runs inside the SAME single Neon HTTP `/sql` transaction request (`{ queries: [...] }`)
 * as the tenant-scoped statement so `is_local = true` holds on the live database
 * (never sent as separate stateless HTTP requests).
 *
 * Two walls, not one: the connection string's role bypasses row-level security
 * today (the honest limit `docs/debt-audit.md` D4 names), so every statement
 * the record makes also carries `org_id` as its first parameter, and this
 * wrapper fails closed if a statement ever arrives unscoped - so a later switch
 * to the app role turns the RLS policies on without changing this seam.
 */
import { assertTenant, type TenantQuery, type TenantSql } from "./tenant-sql.ts";
import type { TransactionalSqlQuery } from "../neon/http-sql.ts";

export const SET_CURRENT_COMPANY = "SELECT set_config('app.current_company_id', $1, true)";

/** Sets the transaction-local tenant GUC (`is_local = true`). */
export async function setTenantConfig(sql: TransactionalSqlQuery, orgId: string): Promise<void> {
  assertTenant(orgId);
  await sql(SET_CURRENT_COMPANY, [orgId]);
}

export function neonTenantSql(sql: TransactionalSqlQuery): TenantSql {
  return async <T>(orgId: string, work: (query: TenantQuery) => Promise<T>): Promise<T> => {
    assertTenant(orgId);
    const query = (async <R = Record<string, unknown>>(
      text: string,
      params: unknown[] = [],
    ): Promise<R[]> => {
      if (params[0] !== orgId) {
        throw new Error(
          `statement not scoped to the tenant: ${text.trim().slice(0, 80)}...`,
        );
      }
      // On live Neon SQL-over-HTTP, send set_config(..., true) and the query
      // together in ONE single HTTP transaction request (`{ queries: [...] }`).
      if (typeof sql.transaction === "function") {
        const results = await sql.transaction<R>([
          { text: SET_CURRENT_COMPANY, params: [orgId] },
          { text, params },
        ]);
        return results[1] ?? [];
      }
      // Fallback for unit-test fake executors that run in-memory on one connection.
      await sql(SET_CURRENT_COMPANY, [orgId]);
      return sql<R>(text, params);
    }) as TenantQuery;

    query.batch = async <R = Record<string, unknown>>(
      statements: Array<{ text: string; params?: unknown[] }>,
    ): Promise<R[][]> => {
      for (const s of statements) {
        if ((s.params ?? [])[0] !== orgId) {
          throw new Error(`statement not scoped to the tenant: ${s.text.trim().slice(0, 80)}...`);
        }
      }
      if (typeof sql.transaction === "function") {
        const results = await sql.transaction<R>([
          { text: SET_CURRENT_COMPANY, params: [orgId] },
          ...statements.map((s) => ({ text: s.text, params: s.params ?? [] })),
        ]);
        return results.slice(1) as R[][];
      }
      await sql(SET_CURRENT_COMPANY, [orgId]);
      const out: R[][] = [];
      for (const s of statements) out.push(await sql<R>(s.text, s.params ?? []));
      return out;
    };

    return work(query);
  };
}
