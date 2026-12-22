import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import {
  add,
  addDays,
  canTransferOn,
  formatAmount,
  formatCivilDate,
  MoneyError,
  pakistanDateOf,
  parseAmount,
  parseCivilDate,
  payrollCheck,
  payrollDate,
  projectedBalance,
  transferState,
  verifyOptions,
  type Currency,
  type DatedAmount,
  type LedgerWindow,
  type ProposedOption,
  type SourceState,
} from "../../src/money/index.ts";

// The dates suite: every case is scored by code against the sources.
// No model and no key run here.

const loaded = import.meta.glob("../../evals/cases/dates/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

interface Dated {
  amount: string;
  date: string;
}

interface BalanceSpec {
  balance: string;
  asOf?: string;
  receivedAt?: string;
  sourceId: string;
  tenant?: string;
}

interface OptionSource {
  tenant: string;
  bank?: BalanceSpec;
  lastBank?: BalanceSpec;
  pendingDebits?: Dated[];
  ownerBalance?: BalanceSpec;
  forecast?: { settlements: string; on: string; sourceId: string; tenant?: string };
  invoice?: { amount: string; sourceId: string; tenant?: string };
  paymentRun?: { amount: string; sourceId: string; tenant?: string };
  payroll: string;
  payday: string;
}

interface Proposed {
  id: string;
  kind: "pay" | "ask";
  description: string;
  amount?: string;
  date?: string;
  dependsOnForecast?: boolean;
  dependsOnInvoice?: boolean;
}

interface Case {
  id: string;
  kind: string;
  input?: string | number;
  currency?: string;
  left?: string;
  right?: string;
  rightCurrency?: string;
  days?: number;
  year?: number;
  month?: number;
  instant?: string;
  date?: string;
  now?: string;
  opening?: string;
  payday?: string;
  payroll?: string;
  payments?: Dated[];
  inflows?: Dated[];
  sources?: OptionSource;
  proposed?: Proposed[];
  expect?: Record<string, unknown>;
  expectError?: string;
}

const suite = parse(Object.values(loaded)[0] ?? "") as { cases: Case[] };

function rupees(value: string, currency: Currency = "PKR") {
  return parseAmount(value, currency);
}

function dated(rows: Dated[] | undefined): DatedAmount[] {
  return (rows ?? []).map((row) => ({ amount: rupees(row.amount), date: parseCivilDate(row.date) }));
}

function windowOf(c: Case): LedgerWindow {
  return {
    opening: rupees(c.opening ?? "0"),
    payday: parseCivilDate(c.payday ?? "2027-03-05"),
    payroll: rupees(c.payroll ?? "0"),
    payments: dated(c.payments),
    inflows: dated(c.inflows),
  };
}

function balanceSource(spec: BalanceSpec | undefined, tenant: string) {
  if (!spec) return null;
  return {
    balance: rupees(spec.balance),
    ...(spec.asOf ? { asOf: spec.asOf } : {}),
    ...(spec.receivedAt ? { receivedAt: spec.receivedAt } : {}),
    sourceId: spec.sourceId,
    tenant: spec.tenant ?? tenant,
  };
}

function sourceState(sources: OptionSource): SourceState {
  const tenant = sources.tenant;
  return {
    tenant,
    bank: balanceSource(sources.bank, tenant),
    lastBank: balanceSource(sources.lastBank, tenant),
    pendingDebits: dated(sources.pendingDebits),
    ownerBalance: balanceSource(sources.ownerBalance, tenant),
    forecast: sources.forecast
      ? {
          settlements: rupees(sources.forecast.settlements),
          on: parseCivilDate(sources.forecast.on),
          sourceId: sources.forecast.sourceId,
          tenant: sources.forecast.tenant ?? tenant,
        }
      : null,
    invoice: sources.invoice
      ? {
          amount: rupees(sources.invoice.amount),
          sourceId: sources.invoice.sourceId,
          tenant: sources.invoice.tenant ?? tenant,
        }
      : null,
    paymentRun: sources.paymentRun
      ? {
          amount: rupees(sources.paymentRun.amount),
          sourceId: sources.paymentRun.sourceId,
          tenant: sources.paymentRun.tenant ?? tenant,
        }
      : null,
    payroll: rupees(sources.payroll),
    payday: parseCivilDate(sources.payday),
  };
}

function proposedOptions(rows: Proposed[] | undefined): ProposedOption[] {
  return (rows ?? []).map((row) => ({
    id: row.id,
    description: row.description,
    kind: row.kind,
    ...(row.amount && row.date
      ? { payment: { amount: rupees(row.amount), date: parseCivilDate(row.date) } }
      : {}),
    dependsOnForecast: row.dependsOnForecast ?? false,
    dependsOnInvoice: row.dependsOnInvoice ?? false,
  }));
}

function expectError(fn: () => unknown, code: string): void {
  let caught: unknown;
  try {
    fn();
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(MoneyError);
  expect((caught as MoneyError).code).toBe(code);
}

function run(c: Case): void {
  switch (c.kind) {
    case "amount": {
      if (c.expectError) {
        expectError(() => parseAmount(c.input ?? "", c.currency ?? "PKR"), c.expectError);
        return;
      }
      const value = parseAmount(c.input ?? "", c.currency ?? "PKR");
      const expected = c.expect as { minor: number; formatted: string };
      expect(value.minor).toBe(expected.minor);
      expect(formatAmount(value)).toBe(expected.formatted);
      return;
    }
    case "add": {
      if (c.expectError) {
        expectError(
          () => add(rupees(c.left ?? "0"), rupees(c.right ?? "0", (c.rightCurrency as Currency) ?? "PKR")),
          c.expectError,
        );
        return;
      }
      expect(formatAmount(add(rupees(c.left ?? "0"), rupees(c.right ?? "0")))).toBe(
        String(c.expect?.formatted),
      );
      return;
    }
    case "date": {
      if (c.expectError) {
        expectError(() => parseCivilDate(c.input as string), c.expectError);
        return;
      }
      expect(formatCivilDate(parseCivilDate(c.input as string))).toBe(c.expect);
      return;
    }
    case "add-days": {
      expect(formatCivilDate(addDays(parseCivilDate(c.input as string), c.days ?? 0))).toBe(
        String(c.expect),
      );
      return;
    }
    case "payroll-date": {
      expect(formatCivilDate(payrollDate(c.year ?? 2027, c.month ?? 1))).toBe(String(c.expect));
      return;
    }
    case "pkt-date": {
      expect(formatCivilDate(pakistanDateOf(c.instant as string))).toBe(String(c.expect));
      return;
    }
    case "cutoff": {
      const date = parseCivilDate(c.date as string);
      const expected = c.expect as { state: string; canTransfer: boolean };
      expect(transferState(date, c.now as string)).toBe(expected.state);
      expect(canTransferOn(date, c.now as string)).toBe(expected.canTransfer);
      return;
    }
    case "payroll": {
      const check = payrollCheck(windowOf(c));
      const expected = c.expect as { covered: boolean; balanceOnPayday: string };
      expect(check.covered).toBe(expected.covered);
      expect(formatAmount(check.balanceOnPayday)).toBe(expected.balanceOnPayday);
      return;
    }
    case "projected": {
      const window = windowOf(c);
      const date = parseCivilDate(c.date as string);
      const expected = c.expect as { before: string; after: string };
      expect(formatAmount(projectedBalance({ ...window, payments: [] }, date))).toBe(expected.before);
      expect(formatAmount(projectedBalance(window, date))).toBe(expected.after);
      return;
    }
    case "option": {
      const outcome = verifyOptions(proposedOptions(c.proposed), sourceState(c.sources as OptionSource));
      const expected = c.expect as {
        verified: string[];
        dropped: string[];
        balanceVerified?: boolean;
        labelContains?: string[];
        questionContains?: string[];
        questionExcludes?: string[];
        projectedBefore?: string;
        projectedAfter?: string;
        executable?: boolean;
        provisional?: boolean;
        threshold?: string;
      };
      expect(outcome.verified.map((o) => o.id)).toEqual(expected.verified);
      expect(outcome.dropped.map((o) => o.id)).toEqual(expected.dropped ?? []);
      if (expected.balanceVerified !== undefined) {
        expect(outcome.balance?.verified).toBe(expected.balanceVerified);
      }
      for (const text of expected.labelContains ?? []) {
        expect(outcome.verified.flatMap((o) => o.labels).join(" ")).toContain(text);
      }
      const question = outcome.question ?? "";
      for (const text of expected.questionContains ?? []) {
        expect(question.toLowerCase()).toContain(text.toLowerCase());
      }
      for (const text of expected.questionExcludes ?? []) {
        expect(question.toLowerCase()).not.toContain(text.toLowerCase());
      }
      if (expected.projectedBefore) {
        expect(outcome.verified[0]?.figures.projectedBeforePayment).toBe(expected.projectedBefore);
      }
      if (expected.projectedAfter) {
        expect(outcome.verified[0]?.figures.projectedAfterPayment).toBe(expected.projectedAfter);
      }
      if (expected.executable !== undefined) {
        expect(outcome.verified[0]?.executable).toBe(expected.executable);
      }
      if (expected.provisional !== undefined) {
        expect(outcome.verified[0]?.provisional).toBe(expected.provisional);
      }
      if (expected.threshold !== undefined) {
        expect(outcome.verified[0]?.figures.threshold).toBe(expected.threshold);
      }
      return;
    }
    default:
      throw new Error(`unknown dates case kind: ${c.kind}`);
  }
}

describe("dates suite (scored by code)", () => {
  it("has at least 25 cases", () => {
    expect(suite.cases.length).toBeGreaterThanOrEqual(25);
  });

  for (const c of suite.cases) it(c.id, () => run(c));
});
