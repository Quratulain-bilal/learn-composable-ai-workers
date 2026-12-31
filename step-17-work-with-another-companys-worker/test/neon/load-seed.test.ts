import { describe, expect, it } from "vitest";
import type { SqlQuery } from "../../src/dsor/adapters/native-neon";
import {
  LOAD_COMPANIES,
  LOAD_ROWS_PER_COMPANY,
  isLoadCompany,
  loadCompanyId,
  loadOwner,
  loadTransactions,
  seedLoadCompanies,
} from "../../src/neon/load-seed";

type Call = { text: string; params: unknown[] };

/** A SqlQuery that records every statement and answers from a canned list. */
function recorder(rowsFor: (text: string) => unknown[]): {
  calls: Call[];
  query: SqlQuery;
} {
  const calls: Call[] = [];
  const query = (async (text: string, params: unknown[] = []) => {
    calls.push({ text, params });
    return rowsFor(text);
  }) as unknown as SqlQuery;
  return { calls, query };
}

describe("load seed", () => {
  it("names the made-up shops and recognises only them", () => {
    expect(loadCompanyId(1)).toBe("co-load-001");
    expect(loadCompanyId(100)).toBe("co-load-100");
    expect(loadOwner(7)).toBe("load-owner-7");
    expect(isLoadCompany("co-load-042")).toBe(true);
    expect(isLoadCompany("co-demo-shop")).toBe(false);
    expect(isLoadCompany("co-load-1000")).toBe(false);
  });

  it("generates the same 100 deterministic rows for a shop", () => {
    const rows = loadTransactions(7);
    expect(rows).toHaveLength(LOAD_ROWS_PER_COMPANY);
    expect(rows[0]).toEqual({
      id: "load-7-1",
      company_id: "co-load-007",
      date: "2026-11-01",
      vendor: "Load Vendor 7-1",
      amount: "107.00",
      currency: "PKR",
      category: "utilities",
    });
    expect(rows[9]?.id).toBe("load-7-10");
    expect(rows[9]?.currency).toBe("USD");
    expect(rows.every((r) => r.vendor.startsWith("Load Vendor 7-"))).toBe(true);
    expect(rows.every((r) => /^\d+\.\d{2}$/.test(r.amount))).toBe(true);
    expect(rows.every((r) => r.date.startsWith("2026-11-"))).toBe(true);
  });

  it("writes the memberships first, then every row, in conflict-safe chunks", async () => {
    const { calls, query } = recorder(() => []);
    const result = await seedLoadCompanies(query);

    expect(result).toEqual({
      wrote: true,
      companies: LOAD_COMPANIES,
      rows: LOAD_COMPANIES * LOAD_ROWS_PER_COMPANY,
    });

    // 1. the sentinel, so a second isolate writes nothing twice
    expect(calls[0]?.text).toContain("FROM transactions");
    expect(calls[0]?.text).toContain("co-load-%");

    // 2. memberships before any row: the door re-checks the membership first
    const members = calls[1];
    expect(members?.text).toContain("INSERT INTO memberships");
    expect(members?.text).toContain("ON CONFLICT DO NOTHING");
    expect(members?.params).toHaveLength(LOAD_COMPANIES * 3);
    expect(members?.params.slice(0, 3)).toEqual(["co-load-001", "load-owner-1", "owner"]);
    expect(members?.text.match(/\(\$\d+, \$\d+, \$\d+\)/g)).toHaveLength(LOAD_COMPANIES);

    // 3. transactions in chunks, every row exactly once
    const inserts = calls.slice(2);
    expect(inserts.length).toBeGreaterThan(0);
    for (const call of inserts) {
      expect(call.text).toContain("INSERT INTO transactions");
      expect(call.text).toContain("ON CONFLICT (id) DO NOTHING");
      expect(call.params.length % 7).toBe(0);
      expect(call.params.length).toBeLessThanOrEqual(3500);
    }
    const written = inserts.reduce((n, c) => n + c.params.length / 7, 0);
    expect(written).toBe(LOAD_COMPANIES * LOAD_ROWS_PER_COMPANY);
    expect(inserts[0]?.params.slice(0, 7)).toEqual([
      "load-1-1",
      "co-load-001",
      "2026-11-01",
      "Load Vendor 1-1",
      "101.00",
      "PKR",
      "utilities",
    ]);
  });

  it("writes nothing when the rows are already in Neon", async () => {
    const { calls, query } = recorder(() => [
      { companies: LOAD_COMPANIES, rows: LOAD_COMPANIES * LOAD_ROWS_PER_COMPANY },
    ]);
    const result = await seedLoadCompanies(query);

    expect(result.wrote).toBe(false);
    expect(result.rows).toBe(LOAD_COMPANIES * LOAD_ROWS_PER_COMPANY);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.text).toContain("FROM transactions");
  });

  it("re-writes a partial seed instead of trusting a half-written set", async () => {
    const { calls, query } = recorder(() => [{ companies: LOAD_COMPANIES, rows: 12 }]);
    const result = await seedLoadCompanies(query);

    expect(result.wrote).toBe(true);
    expect(calls.some((c) => c.text.includes("INSERT INTO memberships"))).toBe(true);
  });
});
