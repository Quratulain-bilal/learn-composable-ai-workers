import { add, compare, subtract } from "./amount.ts";
import { compareDates } from "./date.ts";
import type { CivilDate, Money } from "./types.ts";

export interface DatedAmount {
  readonly amount: Money;
  readonly date: CivilDate;
  readonly sourceId?: string;
}

export interface LedgerWindow {
  readonly opening: Money;
  readonly payday: CivilDate;
  readonly payroll: Money;
  readonly payments?: readonly DatedAmount[];
  readonly inflows?: readonly DatedAmount[];
}

function through(items: readonly DatedAmount[] | undefined, date: CivilDate): Money[] {
  return (items ?? []).filter((item) => compareDates(item.date, date) <= 0).map((item) => item.amount);
}

function total(opening: Money, values: readonly Money[]): Money {
  return values.reduce((running, value) => add(running, value), opening);
}

/** The balance at the end of `date`, from the opening balance and dated rows. */
export function balanceOn(window: LedgerWindow, date: CivilDate): Money {
  const before = total(window.opening, through(window.inflows, date));
  const spent = through(window.payments, date);
  return spent.reduce((running, value) => subtract(running, value), before);
}

export interface PayrollCheck {
  readonly covered: boolean;
  readonly balanceOnPayday: Money;
  readonly payroll: Money;
  readonly shortfall: Money;
}

/**
 * Nadia's rule: no payment may leave the balance on payday below payroll.
 * Payroll itself is the threshold, not a payment in the list; inflows and
 * payments after payday do not count for this check.
 */
export function payrollCheck(window: LedgerWindow): PayrollCheck {
  const balanceOnPayday = balanceOn(window, window.payday);
  const covered = compare(balanceOnPayday, window.payroll) >= 0;
  const shortfall = covered
    ? subtract(balanceOnPayday, balanceOnPayday)
    : subtract(window.payroll, balanceOnPayday);
  return { covered, balanceOnPayday, payroll: window.payroll, shortfall };
}

/**
 * The projected balance on a payment date: everything that has happened by
 * then, including payroll once payday has passed and expected inflows that
 * have arrived. Used for the reference day's 125,000 / 41,000 figures.
 */
export function projectedBalance(window: LedgerWindow, date: CivilDate): Money {
  const afterRows = balanceOn(window, date);
  return compareDates(window.payday, date) <= 0 ? subtract(afterRows, window.payroll) : afterRows;
}
