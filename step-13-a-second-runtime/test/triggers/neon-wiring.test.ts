import { describe, expect, it } from "vitest";
import type { SqlQuery } from "../../src/dsor/adapters/native-neon";
import { neonTenantSql } from "../../src/records/tenant-neon";
import { NeonLeaseStore } from "../../src/triggers/lease-neon";

// Recorded against a fake executor: the SQL contract of the wired Neon
// stores, no network and no key.

const AT = "2027-03-03T08:00:00+05:00";

function recorder(rows: Array<Record<string, unknown>>[]): {
  sql: SqlQuery;
  calls: Array<{ text: string; params: unknown[] }>;
} {
  const calls: Array<{ text: string; params: unknown[] }> = [];
  let i = 0;
  const sql = (async (text: string, params: unknown[] = []) => {
    calls.push({ text, params });
    return rows[Math.min(i++, rows.length - 1)] ?? [];
  }) as SqlQuery;
  return { sql, calls };
}

describe("NeonLeaseStore", () => {
  const input = {
    orgId: "org:sunrise-bakery",
    dutyId: "watch-bills",
    sourceEventId: "msg:1",
    taskId: "task:watch-bills:msg:1",
    now: AT,
    leaseMs: 300_000,
  };

  it("an inserted row is a first claim", async () => {
    const { sql, calls } = recorder([[{ was_inserted: true }]]);
    const store = new NeonLeaseStore(sql);
    expect(await store.claim(input)).toEqual({ status: "claimed" });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.text).toContain("on conflict (org_id, duty_id, source_event_id) do update");
    expect(calls[0]?.text).toContain("lease_until <= $5::timestamptz");
    // The lease ends on the caller's clock, not the database's.
    expect(calls[0]?.params[5]).toBe(new Date(Date.parse(AT) + 300_000).toISOString());
  });

  it("an updated row is the retry after a crashed lease", async () => {
    const { sql } = recorder([[{ was_inserted: false }]]);
    const store = new NeonLeaseStore(sql);
    expect(await store.claim(input)).toEqual({ status: "reclaimed" });
  });

  it("no row from the claim means the key is already taken", async () => {
    const { sql } = recorder([[], [{ state: "done" }]]);
    const store = new NeonLeaseStore(sql);
    expect(await store.claim(input)).toEqual({ status: "duplicate", state: "done" });
  });

  it("a live processing lease is a duplicate too", async () => {
    const { sql } = recorder([[], [{ state: "processing" }]]);
    const store = new NeonLeaseStore(sql);
    expect(await store.claim(input)).toEqual({ status: "duplicate", state: "processing" });
  });

  it("finish marks the key done only while it is still processing", async () => {
    const { sql, calls } = recorder([[]]);
    const store = new NeonLeaseStore(sql);
    await store.finish({
      orgId: input.orgId,
      dutyId: input.dutyId,
      sourceEventId: input.sourceEventId,
      now: AT,
    });
    expect(calls[0]?.text).toContain("set state = 'done'");
    expect(calls[0]?.text).toContain("and state = 'processing'");
    expect(calls[0]?.params).toEqual([
      input.orgId,
      input.dutyId,
      input.sourceEventId,
      AT,
    ]);
  });
});

import { neonHttpQuery } from "../../src/neon/http-sql";

describe("neonTenantSql", () => {
  it("sends set_config(..., true) and the query in ONE Neon HTTP transaction request", async () => {
    const requests: Array<{ url: string; body: unknown }> = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      requests.push({ url: String(input), body: JSON.parse(String(init?.body ?? "{}")) });
      return new Response(
        JSON.stringify({ results: [{ rows: [{ set_config: "org:sunrise-bakery" }] }, { rows: [{ n: 1 }] }] }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }) as typeof fetch;
    try {
      const tenant = neonTenantSql(neonHttpQuery("postgres://ep-demo.example.test/neondb"));
      const rows = await tenant("org:sunrise-bakery", (query) =>
        query("select count(*) as n from event_keys where org_id = $1", ["org:sunrise-bakery"]),
      );
      expect(rows).toEqual([{ n: 1 }]);
      expect(requests).toHaveLength(1);
      expect(requests[0]?.body).toEqual({
        queries: [
          { query: "SELECT set_config('app.current_company_id', $1, true)", params: ["org:sunrise-bakery"] },
          { query: "select count(*) as n from event_keys where org_id = $1", params: ["org:sunrise-bakery"] },
        ],
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("passes a statement through when its first parameter is the tenant (fake executor)", async () => {
    const { sql, calls } = recorder([[], [{ n: 1 }]]);
    const tenant = neonTenantSql(sql);
    const rows = await tenant("org:sunrise-bakery", (query) =>
      query("select count(*) as n from event_keys where org_id = $1", ["org:sunrise-bakery"]),
    );
    expect(rows).toEqual([{ n: 1 }]);
    expect(calls).toHaveLength(2);
    expect(calls[0]?.text).toContain("set_config('app.current_company_id', $1, true)");
    expect(calls[0]?.params).toEqual(["org:sunrise-bakery"]);
  });

  it("fails closed when a statement arrives unscoped", async () => {
    const { sql, calls } = recorder([[]]);
    const tenant = neonTenantSql(sql);
    await expect(
      tenant("org:sunrise-bakery", (query) => query("delete from tasks", [])),
    ).rejects.toThrow("statement not scoped to the tenant");
    expect(calls).toHaveLength(0);
  });

  it("refuses a tenant that is not an org from identity", async () => {
    const { sql } = recorder([[]]);
    const tenant = neonTenantSql(sql);
    await expect(tenant("sunrise", (query) => query("select 1", ["sunrise"]))).rejects.toThrow(
      "the tenant must come from identity",
    );
  });
});
