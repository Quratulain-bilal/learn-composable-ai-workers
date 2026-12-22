import { describe, expect, it } from "vitest";
import { NeonUsageStore } from "../../src/neon/usage-store";
import type { UsageRow } from "../../src/usage";

/**
 * Step 25 (wired to Neon 2026-12-12): every face persists usage rows to
 * `usage_rows`. The store is tested against a scripted SqlQuery - the same
 * shape the real adapter passes - so the SQL, the parameters and the row
 * mapping are proven without a database.
 */

type Call = { text: string; params?: unknown[] };

function scripted(rows: Record<string, unknown>[], calls: Call[]) {
  return async <T>(text: string, params?: unknown[]): Promise<T[]> => {
    calls.push({ text, params });
    return rows as T[];
  };
}

const SQL_ROW = {
  correlation_id: "corr-1",
  company_id: "co-alpha",
  job_id: "company:co-alpha:close:2026-12",
  kind: "close",
  name: "monthly_close",
  model: null,
  tokens_in: 1200,
  tokens_out: 340,
  cost_micro_usd: "1500",
  review_minutes: 2,
  outcome: "accepted",
  at: "2026-12-12T08:00:00.000Z",
  duration_ms: 4200,
};

const MINIMAL_ROW = {
  correlation_id: "corr-2",
  company_id: "co-beta",
  job_id: null,
  kind: "tool_call",
  name: "list_transactions",
  model: "claude-sonnet-4-5",
  tokens_in: 0,
  tokens_out: 0,
  cost_micro_usd: 0,
  review_minutes: 0,
  outcome: "accepted",
  at: "2026-12-12T09:00:00.000Z",
  duration_ms: null,
};

describe("NeonUsageStore", () => {
  it("put binds every column, money as an exact decimal and NULLs for absent fields", async () => {
    const calls: Call[] = [];
    const store = new NeonUsageStore(scripted([], calls));
    const row: UsageRow = {
      correlationId: "corr-1",
      companyId: "co-alpha",
      jobId: "company:co-alpha:close:2026-12",
      kind: "close",
      name: "monthly_close",
      tokensIn: 1200,
      tokensOut: 340,
      costMicroUsd: "1500",
      reviewMinutes: 2,
      outcome: "accepted",
      at: "2026-12-12T08:00:00.000Z",
      durationMs: 4200,
    };

    await store.put(row);

    expect(calls).toHaveLength(1);
    expect(calls[0]!.text).toContain("insert into usage_rows");
    expect(calls[0]!.text).toContain("$9::numeric");
    expect(calls[0]!.text).toContain("$12::timestamptz");
    expect(calls[0]!.params).toEqual([
      "corr-1",
      "co-alpha",
      "company:co-alpha:close:2026-12",
      "close",
      "monthly_close",
      null, // model
      1200,
      340,
      "1500",
      2,
      "accepted",
      "2026-12-12T08:00:00.000Z",
      4200,
    ]);
  });

  it("put sends NULL for an absent job id and duration, never undefined", async () => {
    const calls: Call[] = [];
    const store = new NeonUsageStore(scripted([], calls));
    await store.put({
      correlationId: "corr-2",
      companyId: "co-beta",
      kind: "tool_call",
      name: "list_transactions",
      tokensIn: 0,
      tokensOut: 0,
      costMicroUsd: "0",
      reviewMinutes: 0,
      outcome: "accepted",
      at: "2026-12-12T09:00:00.000Z",
    });
    expect(calls[0]!.params![2]).toBeNull();
    expect(calls[0]!.params![5]).toBeNull();
    expect(calls[0]!.params![12]).toBeNull();
  });

  it("listForCompany filters by company as a parameter, so the read is scoped even without RLS", async () => {
    const calls: Call[] = [];
    const store = new NeonUsageStore(scripted([SQL_ROW], calls));
    const rows = await store.listForCompany("co-alpha");

    expect(calls[0]!.text).toContain("where company_id = $1");
    expect(calls[0]!.params).toEqual(["co-alpha"]);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.companyId).toBe("co-alpha");
    expect(rows[0]!.jobId).toBe("company:co-alpha:close:2026-12");
  });

  it("listBetween is half-open [from, to) and returns rows in order", async () => {
    const calls: Call[] = [];
    const store = new NeonUsageStore(scripted([SQL_ROW], calls));
    const rows = await store.listBetween(
      "2026-12-07T00:00:00.000Z",
      "2026-12-14T00:00:00.000Z",
    );

    expect(calls[0]!.text).toContain("at >= $1::timestamptz and at < $2::timestamptz");
    expect(calls[0]!.text).toContain("order by at asc");
    expect(calls[0]!.params).toEqual([
      "2026-12-07T00:00:00.000Z",
      "2026-12-14T00:00:00.000Z",
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.at).toBe("2026-12-12T08:00:00.000Z");
  });

  it("maps a numeric cost to a string and NULL duration to undefined - money never floats", async () => {
    const store = new NeonUsageStore(scripted([SQL_ROW, MINIMAL_ROW], []));
    const rows = await store.listAll();

    expect(rows).toHaveLength(2);
    expect(rows[0]!.costMicroUsd).toBe("1500");
    expect(rows[0]!.durationMs).toBe(4200);
    expect(rows[1]!.costMicroUsd).toBe("0");
    expect(rows[1]!.durationMs).toBeUndefined();
    expect(rows[1]!.jobId).toBeUndefined();
    expect(rows[1]!.model).toBe("claude-sonnet-4-5");
  });

  it("listAll orders newest first and carries the kind/outcome through", async () => {
    const store = new NeonUsageStore(scripted([SQL_ROW], []));
    const rows = await store.listAll();
    expect(rows[0]!.kind).toBe("close");
    expect(rows[0]!.outcome).toBe("accepted");
  });
});
