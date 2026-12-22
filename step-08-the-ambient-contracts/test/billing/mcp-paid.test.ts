import { describe, expect, it } from "vitest";
import { callMcpTool, setCompanyPlan } from "../../src/mcp/server.ts";
import { createFakeDoor } from "../../src/dsor/index.ts";

describe("paid check through the MCP server (step 37)", () => {
  it("unpaid: reads work, a write is refused with the plans link and no checkout", async () => {
    const companyId = "co-unpaid-drill";
    const { door } = createFakeDoor({
      companyId,
      userId: "u-unpaid",
      role: "owner",
    });
    const ctx = { companyId, userId: "u-unpaid", role: "owner" as const };
    setCompanyPlan({
      companyId,
      plan: "none",
      status: "canceled",
      closesIncluded: 3,
      closesUsed: 0,
      writesIncluded: 500,
      writesUsed: 0,
      usersLimit: 5,
    });

    const read = await callMcpTool(door, ctx, "get_close_status", {
      period: "2026-10",
    });
    expect(read.isError).not.toBe(true);

    const write = await callMcpTool(door, ctx, "record_expense", {
      amount: "250.00",
      currency: "PKR",
      vendor: "Load Vendor",
      category: "supplies",
      occurredOn: "2026-12-01",
      idempotencyKey: "unpaid-write-1",
    });
    expect(write.isError).toBe(true);
    const text = write.content.map((c) => c.text).join("\n");
    expect(text).toMatch(/plans/i);
    expect(text).toContain("https://");
    expect(text).not.toMatch(/card number|cvc|checkout/i);
  });
});
