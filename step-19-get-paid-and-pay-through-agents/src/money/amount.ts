import { MoneyError, type Currency, type Money } from "./types.ts";

const CURRENCIES: ReadonlySet<string> = new Set(["PKR", "AED"]);

function isCurrency(value: string): value is Currency {
  return CURRENCIES.has(value);
}

/**
 * Parse an amount from a source. Accepts "84,000", "PKR 84,000", 84000 and
 * "84000.00"; refuses anything with a fraction of a rupee (".50"), a third
 * decimal, an unknown currency or a non-number. Returns minor units.
 */
export function parseAmount(input: string | number, currency: string = "PKR"): Money {
  if (!isCurrency(currency)) {
    throw new MoneyError("invalid_amount", `unknown currency: ${currency}`);
  }
  let text = typeof input === "number" ? String(input) : input.trim();
  const prefix = /^(PKR|AED)\s*/i.exec(text);
  if (prefix) {
    const named = prefix[1]?.toUpperCase() ?? "";
    if (named !== currency) {
      throw new MoneyError(
        "currency_mismatch",
        `the amount says ${named}, but the record says ${currency}`,
      );
    }
    text = text.slice(prefix[0].length);
  }
  text = text.replace(/,/g, "").trim();
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(text);
  if (!match) {
    throw new MoneyError("invalid_amount", `not an amount: ${JSON.stringify(input)}`);
  }
  const sign = match[1] === "-" ? -1 : 1;
  const whole = Number(match[2]);
  const fraction = match[3] ?? "";
  if (!Number.isSafeInteger(whole) || fraction.length > 2) {
    throw new MoneyError("invalid_amount", `not an amount I can hold exactly: ${text}`);
  }
  const paisa = Number((fraction + "00").slice(0, 2));
  if (paisa !== 0) {
    throw new MoneyError(
      "fractional_rupee",
      `a fraction of a rupee is refused, not rounded: ${text}`,
    );
  }
  return { minor: sign * whole * 100, currency };
}

export function money(minor: number, currency: Currency = "PKR"): Money {
  if (!Number.isSafeInteger(minor)) {
    throw new MoneyError("invalid_amount", `money must be an integer of minor units: ${minor}`);
  }
  return { minor, currency };
}

export function formatAmount(value: Money): string {
  const sign = value.minor < 0 ? "-" : "";
  const absolute = Math.abs(value.minor);
  const whole = Math.floor(absolute / 100);
  const paisa = absolute % 100;
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return paisa === 0
    ? `${sign}${grouped}`
    : `${sign}${grouped}.${String(paisa).padStart(2, "0")}`;
}

export function formatMoney(value: Money): string {
  return `${value.currency} ${formatAmount(value)}`;
}

function sameCurrency(a: Money, b: Money): void {
  if (a.currency !== b.currency) {
    throw new MoneyError(
      "currency_mismatch",
      `cannot mix ${a.currency} and ${b.currency}`,
    );
  }
}

export function add(a: Money, b: Money): Money {
  sameCurrency(a, b);
  return { minor: a.minor + b.minor, currency: a.currency };
}

export function subtract(a: Money, b: Money): Money {
  sameCurrency(a, b);
  return { minor: a.minor - b.minor, currency: a.currency };
}

export function sum(values: readonly Money[], currency: Currency = "PKR"): Money {
  return values.reduce((total, value) => add(total, value), money(0, currency));
}

export function compare(a: Money, b: Money): number {
  sameCurrency(a, b);
  return a.minor === b.minor ? 0 : a.minor < b.minor ? -1 : 1;
}

export function isNegative(value: Money): boolean {
  return value.minor < 0;
}

export function atLeast(value: Money, floor: Money): boolean {
  return compare(value, floor) >= 0;
}
