/**
 * The tenant seam for the record: one transaction per unit of work, with
 * `app.current_company_id` set from identity so the row-level security
 * policies apply. A deployment supplies the real transaction helper; tests
 * supply a fake that applies the same rule. The tenant is never a parameter
 * the model can choose.
 */

export type TenantQuery = (<T = Record<string, unknown>>(
  text: string,
  params?: unknown[],
) => Promise<T[]>) & {
  /** Run multiple statements in one atomic DB transaction (same tenant). */
  batch?<T = Record<string, unknown>>(
    statements: Array<{ text: string; params?: unknown[] }>,
  ): Promise<T[][]>;
};

export type TenantSql = <T>(
  orgId: string,
  work: (query: TenantQuery) => Promise<T>,
) => Promise<T>;

export function assertTenant(orgId: string): void {
  if (!orgId.startsWith("org:") || orgId.length <= 4) {
    throw new Error("the tenant must come from identity, as org:<id>");
  }
}

export type TenantHandler = (
  tenant: string,
  text: string,
  params: unknown[],
) => Promise<Record<string, unknown>[]>;

/**
 * An in-memory transaction for tests: the tenant is fixed for the whole
 * callback, and every statement goes through the handler. The handler is
 * where a fake database applies the RLS rule; a real deployment passes a
 * Postgres transaction that sets app.current_company_id.
 */
export function memoryTenantSql(handler: TenantHandler): TenantSql {
  let current: string | null = null;
  return async <T>(orgId: string, work: (query: TenantQuery) => Promise<T>): Promise<T> => {
    assertTenant(orgId);
    const previous = current;
    if (current !== null && current !== orgId) {
      throw new Error("one transaction cannot switch tenants");
    }
    current = orgId;
    try {
      const query = (async (text: string, params: unknown[] = []) => {
        if (current !== orgId) throw new Error("the tenant changed inside one transaction");
        return handler(orgId, text, params);
      }) as TenantQuery;
      query.batch = async <T = Record<string, unknown>>(
        statements: Array<{ text: string; params?: unknown[] }>,
      ): Promise<T[][]> => {
        const out: T[][] = [];
        for (const s of statements) {
          out.push((await query<T>(s.text, s.params ?? [])) as T[]);
        }
        return out;
      };
      return await work(query);
    } finally {
      current = previous;
    }
  };
}
