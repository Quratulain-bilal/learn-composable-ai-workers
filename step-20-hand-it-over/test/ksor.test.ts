import { describe, expect, it } from "vitest";
import { cite, findCategoryRule, getRule, listRules } from "../src/ksor";
import {
  admittedCount,
  defaultControls,
  exactMoneyControl,
  personalExpenseControl,
} from "../src/ksor/controls";
import { DsorDoor } from "../src/dsor/door";
import { DsorRefusal, type TenantContext } from "../src/dsor/port";
import { createFakeDoor } from "../src/dsor";

const company = { companyId: "co_1", userId: "user_1", role: "reviewer" as const };
const ctx: TenantContext = { ...company };

describe("KSoR loader", () => {
  it("admits only stable, approved rules", () => {
    expect(admittedCount()).toBe(20);
    for (const r of listRules()) {
      expect(r.id.startsWith("rules/")).toBe(true);
      expect(r.approvedBy).toMatch(/^(human:|process:|ksor-starter)/);
      expect(r.approvedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      expect(r.body.length).toBeGreaterThan(0);
    }
  });

  it("cites a rule as document@date and 'none' for an unknown id", () => {
    const rule = getRule("rules/personal-not-business-expense");
    expect(rule).toBeDefined();
    expect(cite(rule)).toBe("rules/personal-not-business-expense@2026-12-03");
    expect(cite(undefined)).toBe("none");
    expect(getRule("rules/does-not-exist")).toBeUndefined();
  });

  it("finds a category rule for a household vendor and abstains otherwise", () => {
    const personal = findCategoryRule("Karachi Grocers", "weekly household groceries");
    expect(personal?.id).toBe("rules/personal-not-business-expense");
    const travel = findCategoryRule("Shell", "fuel for supplier visit");
    expect(travel?.id).toBe("rules/business-travel-expense");
    const unknown = findCategoryRule("Zzz Unknown Vendor", "something unusual");
    expect(unknown).toBeUndefined();
  });
});

describe("KSoR controls compiled into the door", () => {
  it("refuses an expense an admitted rule calls personal", async () => {
    const { door } = createFakeDoor(company, [personalExpenseControl()]);
    await expect(
      door.postEntries(
        ctx,
        "2026-11",
        [{ date: "2026-11-05", account: "owner_drawings", debit: "50000.00", currency: "PKR" }],
        "k-1",
      ),
    ).rejects.toThrow(DsorRefusal);
    try {
      await door.postEntries(
        ctx,
        "2026-11",
        [{ date: "2026-11-05", account: "owner_drawings", debit: "50000.00", currency: "PKR" }],
        "k-1b",
      );
    } catch (e) {
      expect((e as DsorRefusal).code).toBe("control_failed");
      expect((e as DsorRefusal).message).toContain("owner drawing");
    }
  });

  it("allows a business expense and cites the rule it relied on", () => {
    const controls = defaultControls();
    const personal = controls.find((c) => c.id === "personal-not-business-expense");
    expect(personal?.ruleRef).toBe("rules/personal-not-business-expense@2026-12-03");
    expect(
      personal?.allow(ctx, { category: "business_expense", vendor: "Shell" }),
    ).toBe(true);
  });

  it("refuses non-exact money amounts", () => {
    const c = exactMoneyControl();
    expect(c.allow(ctx, { entries: [{ debit: "100.5", currency: "PKR" }] })).toBe(false);
    expect(c.allow(ctx, { entries: [{ debit: "100.50", currency: "PKR" }] })).toBe(true);
    expect(c.allow(ctx, { entries: [{ debit: "0.00", currency: "PKR" }] })).toBe(false);
  });

  it("refuses posting into a closed period", () => {
    const c = defaultControls((p: string) => p === "2026-10").find(
      (x) => x.id === "closed-period",
    );
    expect(c?.allow(ctx, { period: "2026-10" })).toBe(false);
    expect(c?.allow(ctx, { period: "2026-11" })).toBe(true);
  });

  it("records the refusal decision with the rule citation", async () => {
    const { door, adapter } = createFakeDoor(company, [personalExpenseControl()]);
    await expect(
      door.postEntries(
        ctx,
        "2026-11",
        [{ date: "2026-11-05", account: "owner_drawings", debit: "50000.00", currency: "PKR" }],
        "k-ref",
      ),
    ).rejects.toThrow();
    const decisions = adapter.decisionsFor("co_1");
    const refused = decisions.find((d: { outcome: string }) => d.outcome === "refused");
    expect(refused).toBeDefined();
    expect(refused?.ruleRef).toBe("rules/personal-not-business-expense@2026-12-03");
    expect(refused?.command).toBe("postEntries");
  });
});
