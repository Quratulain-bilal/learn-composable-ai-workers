import { describe, expect, it } from "vitest";
import { createFakeDoor } from "../../src/dsor/index.ts";
import { executeTool } from "../../src/tools/execute.ts";
import { MemoryUsageStore } from "../../src/usage.ts";

/**
 * Step 27/cycle 3: recording a sale the way a shop actually sells - several
 * cloth types in one sale, cash or udhaar - through the governed door.
 */

function shop() {
  const { door } = createFakeDoor({ companyId: "co-a", userId: "u-owner", role: "owner" });
  return { door, ctx: { companyId: "co-a", userId: "u-owner", role: "owner" as const } };
}

const sale = (over: Record<string, unknown> = {}) => ({
  occurredOn: "2026-12-10",
  currency: "PKR",
  paid: "cash",
  items: [
    { description: "suit", amount: "2500.00" },
    { description: "chadar", amount: "1000.50" },
  ],
  idempotencyKey: "sale-2026-12-10-001",
  ...over,
});

describe("record_sale", () => {
  it("records several items of one sale as one exact total", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(door, ctx, "record_sale", sale(), {
      usage: new MemoryUsageStore(),
    });
    expect(r.ok).toBe(true);
    const data = r.data as { total: string; itemCount: number };
    expect(data.total).toBe("3500.50");
    expect(data.itemCount).toBe(2);

    const rows = await door.listTransactions(ctx, "2026-12");
    expect(rows.filter((t) => t.category === "cash").map((t) => t.amount)).toEqual(["3500.50"]);
    expect(rows.filter((t) => t.category === "sales").map((t) => t.amount)).toEqual(["3500.50"]);
  });

  it("a credit sale goes to the udhaar khata under the customer's code", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(
      door, ctx, "record_sale",
      sale({ paid: "credit", customerId: "A" }),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(true);
    const rows = await door.listTransactions(ctx, "2026-12");
    expect(rows.some((t) => t.category === "receivable:A")).toBe(true);
  });

  it("refuses a credit sale without a customer code", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(
      door, ctx, "record_sale",
      sale({ paid: "credit" }),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(false);
    expect(String(r.error)).toContain("customerId");
  });

  it("refuses a zero total", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(
      door, ctx, "record_sale",
      sale({ items: [{ description: "suit", amount: "0.00" }] }),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(false);
  });

  it("a retry with the same key records nothing twice", async () => {
    const { door, ctx } = shop();
    const options = { usage: new MemoryUsageStore() };
    const first = await executeTool(door, ctx, "record_sale", sale(), options);
    expect(first.ok).toBe(true);
    const again = await executeTool(door, ctx, "record_sale", sale(), options);
    expect(again.ok).toBe(true);
    const rows = await door.listTransactions(ctx, "2026-12");
    expect(rows.filter((t) => t.category === "cash")).toHaveLength(1);
  });

  it("refuses an amount that is not an exact decimal", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(
      door, ctx, "record_sale",
      sale({ items: [{ description: "suit", amount: "12.345" }] }),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(false);
  });
});
