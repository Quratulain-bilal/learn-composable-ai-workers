import { describe, expect, it } from "vitest";
import { ReceivablesLedger } from "../src/receivables";

describe("udhaar khata (receivables)", () => {
  it("sums credit sales and payments exactly", () => {
    const l = new ReceivablesLedger();
    l.addSale("c1", "35000.00", "2026-12-02");
    l.addSale("c1", "2000.50", "2026-12-05");
    l.addPayment("c1", "5000.00", "2026-12-07");
    expect(l.balanceFor("c1")).toBe("32000.50");
  });

  it("keeps each customer separate", () => {
    const l = new ReceivablesLedger();
    l.addSale("c1", "35000.00", "2026-12-02");
    l.addSale("c2", "20000.00", "2026-12-03");
    l.addSale("c3", "15000.00", "2026-12-04");
    expect(l.balanceFor("c1")).toBe("35000.00");
    expect(l.balanceFor("c2")).toBe("20000.00");
    expect(l.balanceFor("c3")).toBe("15000.00");
    expect(l.total()).toBe("70000.00");
  });

  it("a paid-up customer drops out of the list", () => {
    const l = new ReceivablesLedger();
    l.addSale("c1", "1000.00", "2026-12-02");
    l.addPayment("c1", "1000.00", "2026-12-03");
    expect(l.balanceFor("c1")).toBe("0.00");
    expect(l.balances()).toHaveLength(0);
    expect(l.total()).toBe("0.00");
  });

  it("an overpayment shows as negative, not hidden", () => {
    const l = new ReceivablesLedger();
    l.addSale("c1", "1000.00", "2026-12-02");
    l.addPayment("c1", "1200.00", "2026-12-03");
    expect(l.balanceFor("c1")).toBe("-200.00");
    expect(l.total()).toBe("-200.00");
  });

  it("refuses a bad amount instead of guessing", () => {
    const l = new ReceivablesLedger();
    expect(() => l.addSale("c1", "1,000", "2026-12-02")).toThrow(/exact decimal/);
    expect(() => l.addPayment("c1", "abc", "2026-12-02")).toThrow(/exact decimal/);
  });

  it("lists the biggest debt first", () => {
    const l = new ReceivablesLedger();
    l.addSale("small", "15000.00", "2026-12-02");
    l.addSale("big", "35000.00", "2026-12-02");
    l.addSale("mid", "20000.00", "2026-12-02");
    expect(l.balances().map((b) => b.customerId)).toEqual(["big", "mid", "small"]);
  });
});
