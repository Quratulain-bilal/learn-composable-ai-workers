import type { SqlQuery } from "../dsor/adapters/native-neon";

/**
 * The real SqlQuery over Neon's SQL-over-HTTP endpoint: a plain fetch, so it
 * runs in the Worker with no extra dependency. The connection string is a
 * secret from the environment - it is sent as a header and never logged.
 */
export function neonHttpQuery(connectionString: string): SqlQuery {
  const host = new URL(connectionString).hostname;
  const endpoint = `https://${host}/sql`;
  return async <T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> => {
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
  };
}
