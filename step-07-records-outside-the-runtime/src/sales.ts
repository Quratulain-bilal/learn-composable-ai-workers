/**
 * Bikri khata (sales book): the day's sales, each paid in cash or on credit.
 *
 * Credit sales feed the udhaar khata, so the two books never disagree.
 * Money is exact: decimal strings, added as whole paisa, never floats.
 */

import { ReceivablesLedger } from "./receivables";

export interface SaleEntry {
  date: string;
  amount: string;
  paid: "cash" | "credit";
  /** Required for a credit sale, so it can go on the udhaar khata. */
  customerId?: string;
}

const AMOUNT = /^\d+(\.\d{1,2})?$/;

const toPaisa = (amount: string): bigint => {
  if (!AMOUNT.test(amount)) throw new Error(`amount must be an exact decimal: ${amount}`);
  const [whole = "0", frac = ""] = amount.split(".");
  return BigInt(whole) * 100n + BigInt((frac + "00").slice(0, 2));
};

const fromPaisa = (paisa: bigint): string => {
  const sign = paisa < 0n ? "-" : "";
  const abs = paisa < 0n ? -paisa : paisa;
  return `${sign}${abs / 100n}.${(abs % 100n).toString().padStart(2, "0")}`;
};

export class SalesBook {
  private readonly entries: SaleEntry[] = [];

  addSale(entry: SaleEntry): void {
    const paisa = toPaisa(entry.amount);
    if (paisa <= 0n) throw new Error(`amount must be greater than zero: ${entry.amount}`);
    if (entry.paid === "credit" && !entry.customerId) {
      throw new Error("a credit sale needs a customerId so it can be collected");
    }
    this.entries.push({ ...entry });
  }

  private totalOf(paid: SaleEntry["paid"]): string {
    let paisa = 0n;
    for (const e of this.entries) if (e.paid === paid) paisa += toPaisa(e.amount);
    return fromPaisa(paisa);
  }

  cashTotal(): string {
    return this.totalOf("cash");
  }

  creditTotal(): string {
    return this.totalOf("credit");
  }

  total(): string {
    return fromPaisa(toPaisa(this.cashTotal()) + toPaisa(this.creditTotal()));
  }

  /** All credit sales as one udhaar ledger, ready for the close. */
  toReceivables(): ReceivablesLedger {
    const ledger = new ReceivablesLedger();
    for (const e of this.entries) {
      if (e.paid === "credit") ledger.addSale(e.customerId!, e.amount, e.date);
    }
    return ledger;
  }

  history(): SaleEntry[] {
    return [...this.entries];
  }
}
