/**
 * Udhaar khata (receivables): who owes the shop how much.
 *
 * Money is exact: amounts are decimal strings, added and subtracted as
 * whole paisa (integers), never as floats. A customer is an opaque ID;
 * the owner keeps the real names outside the system.
 */

export interface ReceivableEntry {
  customerId: string;
  /** Positive for a credit sale, negative for a payment. */
  amount: string;
  date: string;
  kind: "sale" | "payment";
}

const AMOUNT = /^-?\d+(\.\d{1,2})?$/;

const toPaisa = (amount: string): bigint => {
  if (!AMOUNT.test(amount)) throw new Error(`amount must be an exact decimal: ${amount}`);
  const negative = amount.startsWith("-");
  const [whole = "0", frac = ""] = (negative ? amount.slice(1) : amount).split(".");
  const paisa = BigInt(whole) * 100n + BigInt((frac + "00").slice(0, 2));
  return negative ? -paisa : paisa;
};

/** Amounts the owner enters are always positive; only balances go negative. */
const positive = (amount: string): bigint => {
  const paisa = toPaisa(amount);
  if (paisa <= 0n) throw new Error(`amount must be greater than zero: ${amount}`);
  return paisa;
};

const fromPaisa = (paisa: bigint): string => {
  const sign = paisa < 0n ? "-" : "";
  const abs = paisa < 0n ? -paisa : paisa;
  return `${sign}${abs / 100n}.${(abs % 100n).toString().padStart(2, "0")}`;
};

export class ReceivablesLedger {
  private readonly entries: ReceivableEntry[] = [];

  addSale(customerId: string, amount: string, date: string): void {
    positive(amount); // validate before storing
    this.entries.push({ customerId, amount, date, kind: "sale" });
  }

  addPayment(customerId: string, amount: string, date: string): void {
    positive(amount);
    this.entries.push({ customerId, amount, date, kind: "payment" });
  }

  /** How much one customer still owes (negative means they overpaid). */
  balanceFor(customerId: string): string {
    let paisa = 0n;
    for (const e of this.entries) {
      if (e.customerId !== customerId) continue;
      paisa += e.kind === "sale" ? toPaisa(e.amount) : -toPaisa(e.amount);
    }
    return fromPaisa(paisa);
  }

  /** Every customer with a non-zero balance, largest first. */
  balances(): Array<{ customerId: string; owes: string }> {
    const ids = [...new Set(this.entries.map((e) => e.customerId))];
    return ids
      .map((customerId) => ({ customerId, owes: this.balanceFor(customerId) }))
      .filter((b) => b.owes !== "0.00")
      .sort((a, b) => toPaisa(b.owes) > toPaisa(a.owes) ? 1 : -1);
  }

  /** Total still owed by everyone. */
  total(): string {
    let paisa = 0n;
    for (const b of this.balances()) paisa += toPaisa(b.owes);
    return fromPaisa(paisa);
  }

  history(): ReceivableEntry[] {
    return [...this.entries];
  }
}
