import { describe, expect, it } from "vitest";
import { executeTool } from "../src/tools/execute";
import { createFakeDoor } from "../src/dsor";
import {
  MemoryUsageStore,
  buildWeeklyReport,
  newCorrelationId,
  recordUsage,
  type UsageRow,
} from "../src/usage";

/**
 * Step 25 (book 35.6, 36.8): one usage row per tool call with the same
 * correlation ID as the result; a company reads only its own rows; the
 * weekly report shows the share accepted without correction.
 */

const A = { companyId: "co-alpha", userId: "user-a-owner" };
const B = { companyId: "co-beta", userId: "user-b-owner" };

function ctxFor(companyId: string, userId: string) {
  return { companyId, userId, role: "owner" as const };
}

function doorFor(companyId: string, userId: string) {
  return createFakeDoor({ companyId, userId, role: "owner" }).door;
}

describe("usage rows — one per tool call, same correlation ID", () => {
  it("an accepted list_transactions writes exactly one row matching the result", async () => {
    const usage = new MemoryUsageStore();
    const door = doorFor(A.companyId, A.userId);
    const ctx = ctxFor(A.companyId, A.userId);

    const result = await executeTool(
      door,
      ctx,
      "list_transactions",
      { month: "2026-11" },
      { usage },
    );
    expect(result.ok).toBe(true);

    const rows = await usage.listAll();
    expect(rows).toHaveLength(1);
    expect(rows[0]!.correlationId).toBe(result.correlationId);
    expect(rows[0]!.companyId).toBe(A.companyId);
    expect(rows[0]!.kind).toBe("tool_call");
    expect(rows[0]!.name).toBe("list_transactions");
    expect(rows[0]!.outcome).toBe("accepted");
  });

  it("a refused call still writes one row with outcome refused", async () => {
    const usage = new MemoryUsageStore();
    const door = doorFor(A.companyId, A.userId);
    const ctx = ctxFor(A.companyId, A.userId);

    const result = await executeTool(
      door,
      ctx,
      "list_transactions",
      { month: "2026-11", companyId: B.companyId },
      { usage },
    );
    expect(result.ok).toBe(false);

    const rows = await usage.listAll();
    expect(rows).toHaveLength(1);
    expect(rows[0]!.correlationId).toBe(result.correlationId);
    expect(rows[0]!.outcome).toBe("refused");
    expect(rows[0]!.companyId).toBe(A.companyId);
  });

  it("two calls write two rows with distinct correlation IDs", async () => {
    const usage = new MemoryUsageStore();
    const door = doorFor(A.companyId, A.userId);
    const ctx = ctxFor(A.companyId, A.userId);

    const first = await executeTool(
      door,
      ctx,
      "list_transactions",
      { month: "2026-11" },
      { usage },
    );
    const second = await executeTool(
      door,
      ctx,
      "list_transactions",
      { month: "2026-12" },
      { usage },
    );
    expect(first.correlationId).not.toBe(second.correlationId);

    const rows = await usage.listAll();
    expect(rows).toHaveLength(2);
    const ids = rows.map((r) => r.correlationId);
    expect(ids).toContain(first.correlationId);
    expect(ids).toContain(second.correlationId);
    expect(new Set(ids).size).toBe(2);
  });

  it("usage never breaks the tool path when the store throws", async () => {
    const broken = {
      async put(): Promise<void> {
        throw new Error("disk full");
      },
      async listForCompany(): Promise<UsageRow[]> {
        return [];
      },
      async listAll(): Promise<UsageRow[]> {
        return [];
      },
      async listBetween(): Promise<UsageRow[]> {
        return [];
      },
    };
    const door = doorFor(A.companyId, A.userId);
    const ctx = ctxFor(A.companyId, A.userId);
    const result = await executeTool(
      door,
      ctx,
      "list_transactions",
      { month: "2026-11" },
      { usage: broken },
    );
    expect(result.ok).toBe(true);
  });
});

describe("tenant isolation — a company reads only its own usage rows", () => {
  it("listForCompany never returns another company's rows", async () => {
    const usage = new MemoryUsageStore();
    const doorA = doorFor(A.companyId, A.userId);
    const doorB = doorFor(B.companyId, B.userId);
    const ctxA = ctxFor(A.companyId, A.userId);
    const ctxB = ctxFor(B.companyId, B.userId);

    await executeTool(
      doorA,
      ctxA,
      "list_transactions",
      { month: "2026-11" },
      { usage },
    );
    await executeTool(
      doorB,
      ctxB,
      "list_transactions",
      { month: "2026-11" },
      { usage },
    );
    await recordUsage(usage, {
      correlationId: newCorrelationId(),
      companyId: B.companyId,
      kind: "close",
      name: "monthly_close",
      outcome: "accepted",
    });

    const onlyA = await usage.listForCompany(A.companyId);
    expect(onlyA.length).toBeGreaterThanOrEqual(1);
    for (const row of onlyA) {
      expect(row.companyId).toBe(A.companyId);
      expect(row.companyId).not.toBe(B.companyId);
    }

    const onlyB = await usage.listForCompany(B.companyId);
    expect(onlyB.length).toBeGreaterThanOrEqual(2);
    for (const row of onlyB) {
      expect(row.companyId).toBe(B.companyId);
    }

    // No row of A appears under B and vice versa.
    const aIds = new Set(onlyA.map((r) => r.correlationId));
    const bIds = new Set(onlyB.map((r) => r.correlationId));
    for (const id of aIds) expect(bIds.has(id)).toBe(false);
  });

  it("a tool argument naming another company never writes a row for that company", async () => {
    const usage = new MemoryUsageStore();
    const door = doorFor(A.companyId, A.userId);
    const ctx = ctxFor(A.companyId, A.userId);

    await executeTool(
      door,
      ctx,
      "list_transactions",
      { month: "2026-11", companyId: B.companyId },
      { usage },
    );

    const rowsB = await usage.listForCompany(B.companyId);
    expect(rowsB).toHaveLength(0);
    const rowsAll = await usage.listAll();
    expect(rowsAll.every((r) => r.companyId === A.companyId)).toBe(true);
  });
});

describe("listBetween — the window the Monday brief reads", () => {
  it("returns only rows inside [from, to): the boundary row at `to` belongs to next week", async () => {
    const usage = new MemoryUsageStore();
    const row = (correlationId: string, at: Date): UsageRow => ({
      correlationId,
      companyId: A.companyId,
      kind: "close",
      name: "monthly_close_complete",
      tokensIn: 0,
      tokensOut: 0,
      costMicroUsd: "0",
      reviewMinutes: 0,
      outcome: "accepted",
      at: at.toISOString(),
    });
    await usage.put(row("before", new Date("2026-12-06T23:59:59.999Z")));
    await usage.put(row("in-week", new Date("2026-12-12T08:00:00.000Z")));
    await usage.put(row("at-boundary", new Date("2026-12-14T00:00:00.000Z")));

    const rows = await usage.listBetween(
      "2026-12-07T00:00:00.000Z",
      "2026-12-14T00:00:00.000Z",
    );
    expect(rows.map((r) => r.correlationId)).toEqual(["in-week"]);
  });

  it("an empty window is an empty list, not an error", async () => {
    const usage = new MemoryUsageStore();
    const rows = await usage.listBetween(
      "2026-12-07T00:00:00.000Z",
      "2026-12-14T00:00:00.000Z",
    );
    expect(rows).toEqual([]);
  });
});

describe("weekly report — fifty made-up jobs (baseline only)", () => {
  it("shows active companies, jobs, cost and accepted-without-correction", async () => {
    const usage = new MemoryUsageStore();
    const now = new Date();

    // 50 made-up jobs across 5 companies; synthetic, never real customers.
    const companies = [
      "co-made-up-1",
      "co-made-up-2",
      "co-made-up-3",
      "co-made-up-4",
      "co-made-up-5",
    ];
    for (let i = 0; i < 50; i += 1) {
      const companyId = companies[i % companies.length]!;
      const correlationId = `made-up-job-${i}`;
      const outcome: UsageRow["outcome"] =
        i % 5 === 0 ? "corrected" : "accepted";
      await recordUsage(usage, {
        correlationId,
        companyId,
        jobId: correlationId,
        kind: "close",
        name: "monthly_close",
        outcome,
        costMicroUsd: "1200",
        now,
      });
      await recordUsage(usage, {
        correlationId,
        companyId,
        jobId: correlationId,
        kind: "tool_call",
        name: "list_transactions",
        outcome: "accepted",
        costMicroUsd: "300",
        now,
      });
    }

    const report = buildWeeklyReport(await usage.listAll(), now);
    expect(report.activeCompanies).toBe(5);
    expect(report.jobs).toBe(50);
    expect(report.toolCalls).toBe(50);
    // 50 accepted + 10 corrected among close rows → accepted / (accepted+corrected)
    // close rows: 40 accepted + 10 corrected; tool rows all accepted but outcome
    // ratio uses accepted+corrected only.
    expect(report.accepted).toBeGreaterThan(0);
    expect(report.corrected).toBe(10);
    expect(report.acceptedWithoutCorrection).not.toBeNull();
    expect(report.acceptedWithoutCorrection!).toBeGreaterThan(0.5);
    expect(report.acceptedWithoutCorrection!).toBeLessThanOrEqual(1);
    expect(BigInt(report.costMicroUsd)).toBe(50n * 1500n);
    expect(report.byCompany).toHaveLength(5);
    expect(report.weekStart).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(report.weekEnd).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("an empty week reports null accepted-without-correction, not zero", () => {
    const report = buildWeeklyReport([], new Date("2026-06-01T12:00:00Z"));
    expect(report.jobs).toBe(0);
    expect(report.acceptedWithoutCorrection).toBeNull();
    expect(report.activeCompanies).toBe(0);
  });
});
