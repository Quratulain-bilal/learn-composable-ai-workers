import { describe, expect, it } from "vitest";
import { SalesBook } from "../src/sales";

describe("bikri khata (sales book)", () => {
  it("adds cash and credit sales exactly", () => {
    const b = new SalesBook();
    b.addSale({ date: "2026-12-02", amount: "180000.00", paid: "cash" });
    b.addSale({ date: "2026-12-03", amount: "70000.00", paid: "credit", customerId: "A" });
    expect(b.cashTotal()).toBe("180000.00");
    expect(b.creditTotal()).toBe("70000.00");
    expect(b.total()).toBe("250000.00");
  });

  it("refuses a credit sale without a customer", () => {
    const b = new SalesBook();
    expect(() =>
      b.addSale({ date: "2026-12-03", amount: "1000.00", paid: "credit" }),
    ).toThrow(/customerId/);
  });

  it("refuses a bad or zero amount", () => {
    const b = new SalesBook();
    expect(() => b.addSale({ date: "2026-12-03", amount: "1,000", paid: "cash" })).toThrow(
      /exact decimal/,
    );
    expect(() => b.addSale({ date: "2026-12-03", amount: "0.00", paid: "cash" })).toThrow(
      /greater than zero/,
    );
  });

  it("credit sales feed the udhaar khata", () => {
    const b = new SalesBook();
    b.addSale({ date: "2026-12-02", amount: "35000.00", paid: "credit", customerId: "A" });
    b.addSale({ date: "2026-12-03", amount: "20000.00", paid: "credit", customerId: "B" });
    b.addSale({ date: "2026-12-04", amount: "15000.00", paid: "credit", customerId: "C" });
    b.addSale({ date: "2026-12-05", amount: "5000.00", paid: "cash" });

    const udhaar = b.toReceivables();
    expect(udhaar.balanceFor("A")).toBe("35000.00");
    expect(udhaar.total()).toBe("70000.00");
  });

  it("an empty book is zero, not an error", () => {
    const b = new SalesBook();
    expect(b.total()).toBe("0.00");
  });
});
