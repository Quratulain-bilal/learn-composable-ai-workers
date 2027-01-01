import type { SqlQuery } from "../dsor/adapters/native-neon";

export interface TransactionalSqlQuery extends SqlQuery {
  /**
   * Executes multiple SQL statements inside a single Neon SQL-over-HTTP
   * transaction request (`POST /sql` with `{ queries: [...] }`), so
   * transaction-local settings like `set_config(..., true)` apply to every
   * statement in the same PostgreSQL transaction and connection.
   */
  transaction?<T = Record<string, unknown>>(
    statements: Array<{ text: string; params?: unknown[] }>,
  ): Promise<T[][]>;
}

/**
 * The real SqlQuery over Neon's SQL-over-HTTP endpoint: a plain fetch, so it
 * runs in the Worker with no extra dependency. The connection string is a
 * secret from the environment - it is sent as a header and never logged.
 */
export function neonHttpQuery(connectionString: string): TransactionalSqlQuery {
  const host = new URL(connectionString).hostname;
  const endpoint = `https://${host}/sql`;

  const queryFn = (async <T = Record<string, unknown>>(
    text: string,
    params: unknown[] = [],
  ): Promise<T[]> => {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Neon-Connection-String": connectionString,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query: text, params }),
    });
    if (!res.ok) {
      throw new Error(`Neon query failed with HTTP ${res.status}`);
    }
    const data = (await res.json()) as { rows?: T[] };
    return data.rows ?? [];
  }) as TransactionalSqlQuery;

  queryFn.transaction = async <T = Record<string, unknown>>(
    statements: Array<{ text: string; params?: unknown[] }>,
  ): Promise<T[][]> => {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Neon-Connection-String": connectionString,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        queries: statements.map((s) => ({ query: s.text, params: s.params ?? [] })),
      }),
    });
    if (!res.ok) {
      throw new Error(`Neon transaction failed with HTTP ${res.status}`);
    }
    const data = (await res.json()) as { results?: Array<{ rows?: T[] }> };
    return (data.results ?? []).map((r) => r.rows ?? []);
  };

  return queryFn;
}
