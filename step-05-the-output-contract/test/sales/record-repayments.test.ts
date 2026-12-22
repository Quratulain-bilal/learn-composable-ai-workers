import { describe, expect, it } from "vitest";
import { createFakeDoor } from "../../src/dsor/index.ts";
import { executeTool } from "../../src/tools/execute.ts";
import { MemoryUsageStore } from "../../src/usage.ts";

/**
 * Cycle 4 product gaps named by the founder: money coming back on udhaar,
 * and opening cash - both through the governed door, both exact decimals.
 */

function shop() {
  const { door } = createFakeDoor({ companyId: "co-a", userId: "u-owner", role: "owner" });
  return { door, ctx: { companyId: "co-a", userId: "u-owner", role: "owner" as const } };
}

const payment = (over: Record<string, unknown> = {}) => ({
  occurredOn: "2026-12-15",
  currency: "PKR",
  customerId: "A",
  amount: "10000.00",
  idempotencyKey: "udhaar-pay-2026-12-15-001",
  ...over,
});

const opening = (over: Record<string, unknown> = {}) => ({
  occurredOn: "2026-12-01",
  currency: "PKR",
  amount: "45000.00",
  idempotencyKey: "opening-2026-12-001",
  ...over,
});

describe("record_udhaar_payment", () => {
  it("posts cash against the customer's receivable so the balance falls", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(door, ctx, "record_udhaar_payment", payment(), {
      usage: new MemoryUsageStore(),
    });
    expect(r.ok).toBe(true);
    const rows = await door.listTransactions(ctx, "2026-12");
    expect(rows.some((t) => t.category === "cash" && t.amount === "10000.00")).toBe(true);
    expect(rows.some((t) => t.category === "receivable:A" && t.amount === "10000.00")).toBe(true);
  });

  it("a retry with the same key records nothing twice", async () => {
    const { door, ctx } = shop();
    const options = { usage: new MemoryUsageStore() };
    await executeTool(door, ctx, "record_udhaar_payment", payment(), options);
    const again = await executeTool(door, ctx, "record_udhaar_payment", payment(), options);
    expect(again.ok).toBe(true);
    const rows = await door.listTransactions(ctx, "2026-12");
    expect(rows.filter((t) => t.category === "cash")).toHaveLength(1);
  });

  it("refuses an amount that is not an exact decimal", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(
      door, ctx, "record_udhaar_payment",
      payment({ amount: "99.999" }),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(false);
  });
});

describe("record_opening_cash", () => {
  it("posts cash against opening-balance", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(door, ctx, "record_opening_cash", opening(), {
      usage: new MemoryUsageStore(),
    });
    expect(r.ok).toBe(true);
    const rows = await door.listTransactions(ctx, "2026-12");
    expect(rows.some((t) => t.category === "cash" && t.amount === "45000.00")).toBe(true);
    expect(rows.some((t) => t.category === "opening-balance" && t.amount === "45000.00")).toBe(true);
  });

  it("a retry with the same key records nothing twice", async () => {
    const { door, ctx } = shop();
    const options = { usage: new MemoryUsageStore() };
    await executeTool(door, ctx, "record_opening_cash", opening(), options);
    await executeTool(door, ctx, "record_opening_cash", opening(), options);
    const rows = await door.listTransactions(ctx, "2026-12");
    expect(rows.filter((t) => t.category === "opening-balance")).toHaveLength(1);
  });

  it("refuses a zero amount", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(
      door, ctx, "record_opening_cash",
      opening({ amount: "0.00" }),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(false);
  });
});
