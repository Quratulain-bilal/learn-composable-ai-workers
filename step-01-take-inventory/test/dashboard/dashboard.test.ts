import { describe, expect, it } from "vitest";
import { createFakeDoor } from "../../src/dsor/index.ts";
import { executeTool } from "../../src/tools/execute.ts";
import { MemoryUsageStore } from "../../src/usage.ts";
import { fromMicro } from "../../src/dashboard/fetch.ts";
import { DASHBOARD_BUNDLE_HTML } from "../../src/screens/dashboard-bundle.ts";
import { SCREEN_PAYLOAD_BUDGET_BYTES } from "../../src/screens/model.ts";

function shop(companyId = "co-a") {
  const { door, adapter } = createFakeDoor({
    companyId,
    userId: "u-owner",
    role: "owner",
  });
  adapter.seedTransactions(companyId, [
    { id: "t1", date: "2026-11-03", vendor: "Metro Flour", amount: "4250.00", currency: "PKR", category: "supplies" },
    { id: "t2", date: "2026-11-12", vendor: "City Electric", amount: "18000.00", currency: "PKR", category: "utilities" },
    { id: "t3", date: "2026-11-20", vendor: "Harbor Freight", amount: "75.00", currency: "USD", category: "supplies" },
  ]);
  return { door, adapter, ctx: { companyId, userId: "u-owner", role: "owner" as const } };
}

const layout = (parts: unknown[], extra: Record<string, unknown> = {}) => ({
  title: "November at a glance",
  answer: "You spent 22,250 PKR and 75 USD in November; cash answer below.",
  parts,
  ...extra,
});

describe("show_dashboard - approved lists only", () => {
  it("refuses a part that is not on the approved list", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(
      door, ctx, "show_dashboard",
      layout([{ part: "html_page", query: "spend_by_category", period: "2026-11" }]),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(false);
  });

  it("refuses a data query that is not on the fixed list (no free SQL)", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(
      door, ctx, "show_dashboard",
      layout([{ part: "comparison", query: "select * from usage_rows", period: "2026-11" }]),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(false);
  });

  it("refuses a part paired with a query it may not show", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(
      door, ctx, "show_dashboard",
      layout([{ part: "figure", query: "open_questions" }]),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(false);
  });
});

describe("show_dashboard - the server fetches, the model only chooses", () => {
  it("takes no data from the model's input: values match the signed-in company's records", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(
      door, ctx, "show_dashboard",
      layout(
        [{ part: "trend", query: "monthly_spend" }],
        { data: { attacker: "injected" }, companyId: "co-b" },
      ),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(false);
    const clean = await executeTool(
      door, ctx, "show_dashboard",
      layout([{ part: "trend", query: "monthly_spend" }]),
      { usage: new MemoryUsageStore() },
    );
    expect(clean.ok).toBe(true);
    const text = JSON.stringify(clean.data);
    expect(text).not.toContain("attacker");
    expect(text).toContain("2026-11");
  });

  it("a record holding HTML or script stays text data", async () => {
    const { door, adapter, ctx } = shop();
    adapter.seedTransactions("co-a", [
      { id: "evil", date: "2026-11-21", vendor: "<script>alert(1)</script>", amount: "2.00", currency: "PKR", category: "supplies" },
    ]);
    const r = await executeTool(
      door, ctx, "show_dashboard",
      layout([{ part: "comparison", query: "spend_by_supplier", period: "2026-11" }]),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(true);
    // The text answer never carries the record's markup...
    expect(r.summary).not.toContain("<script>");
    // ...the payload carries it as a plain string inside JSON data...
    expect(JSON.stringify(r.data)).toContain("<script>alert(1)</script>");
    // ...and our own screen code never turns data into markup.
    const { default: source } = await import("../../screens/dashboard/DashboardScreen.tsx?raw");
    expect(source).not.toMatch(/dangerouslySetInnerHTML/);
    expect(source).not.toMatch(/\.innerHTML\s*=/);
  });

  it("company A never sees company B in a comparison", async () => {
    const a = shop("co-a");
    const b = shop("co-b");
    b.adapter.seedTransactions("co-b", [
      { id: "b1", date: "2026-11-01", vendor: "B Secret Supplier", amount: "999999.00", currency: "PKR", category: "rent" },
    ]);
    const r = await executeTool(
      a.door, a.ctx, "show_dashboard",
      layout([{ part: "comparison", query: "spend_by_category", period: "2026-11" }]),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(true);
    expect(JSON.stringify(r.data)).not.toContain("B Secret Supplier");
  });

  it("a company ID in the arguments is refused (accountant or not, the tenant comes from the session)", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(
      door, ctx, "show_dashboard",
      layout([{ part: "status_board", query: "close_status", period: "2026-11" }], { companyId: "co-b" }),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(false);
  });
});

describe("show_dashboard - the rest of the contract", () => {
  it("every screen has a complete text answer (the summary is the model's answer)", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(
      door, ctx, "show_dashboard",
      layout([{ part: "figure", query: "cash_position" }]),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(true);
    expect(r.summary).toContain("You spent");
  });

  it("a list item's click is a registered, checked tool call", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(
      door, ctx, "show_dashboard",
      layout([{ part: "action_list", query: "open_questions", period: "2026-11" }]),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(true);
    const payload = r.data as { parts: Array<{ data: { items?: Array<{ tool?: string }> } }> };
    const calls = (payload.parts[0]?.data.items ?? []).map((i) => i.tool);
    const { TOOL_REGISTRY } = await import("../../src/tools/index.ts");
    for (const t of calls) expect(Object.keys(TOOL_REGISTRY)).toContain(t);
  });

  it("amounts for the model are readable: every micro total has its text", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(
      door, ctx, "show_dashboard",
      layout([{ part: "trend", query: "monthly_spend" }]),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(true);
    const payload = r.data as {
      parts: Array<{
        data: {
          points: Array<{ totals: Array<{ currency: string; amount: string; text: string }> }>;
          amountUnit?: string;
        };
      }>;
    };
    const trend = payload.parts[0]?.data;
    expect(trend?.amountUnit).toContain("millionths");
    const totals = (trend?.points ?? []).flatMap((point) => point.totals);
    expect(totals.length).toBeGreaterThan(0);
    for (const total of totals) {
      expect(total.text).toBe(`${total.currency} ${fromMicro(BigInt(total.amount))}`);
      expect(total.text).not.toBe(total.amount);
    }
  });

  it("the payload stays within the screen budget", async () => {    const { door, ctx } = shop();
    const r = await executeTool(
      door, ctx, "show_dashboard",
      layout([
        { part: "status_board", query: "close_status", period: "2026-11" },
        { part: "comparison", query: "spend_by_category", period: "2026-11" },
        { part: "trend", query: "monthly_spend" },
        { part: "action_list", query: "exceptions", period: "2026-11" },
      ]),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(true);
    const bytes = new TextEncoder().encode(JSON.stringify(r.data)).length;
    expect(bytes).toBeLessThanOrEqual(SCREEN_PAYLOAD_BUDGET_BYTES);
  });

  it("at most four parts, so a dashboard stays a glance", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(
      door, ctx, "show_dashboard",
      layout([
        { part: "figure", query: "cash_position" },
        { part: "figure", query: "profit", period: "2026-11" },
        { part: "trend", query: "monthly_spend" },
        { part: "status_board", query: "close_status", period: "2026-11" },
        { part: "comparison", query: "spend_by_category", period: "2026-11" },
      ]),
      { usage: new MemoryUsageStore() },
    );
    expect(r.ok).toBe(false);
  });
});
