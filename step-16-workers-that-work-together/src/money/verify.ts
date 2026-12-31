import { compare, formatAmount, money, subtract } from "./amount.ts";
import { payrollCheck, projectedBalance, type DatedAmount, type LedgerWindow } from "./balance.ts";
import { compareDates, formatCivilDate } from "./date.ts";
import type { CivilDate, Money } from "./types.ts";

/**
 * The model proposes options; this module checks them (rail 3).
 * Every figure an option carries is computed here from the sources, and an
 * option that fails a check is dropped with its reason, never shown.
 *
 * Design call (NOTES.md, Me): a balance Nadia typed may only shape
 * provisional options. It never satisfies the payroll rule, never produces a
 * "covered, 126,000 after" verdict (a threshold instead), and never makes an
 * option executable - execution re-checks a bank-verified balance.
 */

export interface BalanceSource {
  readonly balance: Money;
  /** When the source says the balance was true. Missing -> weakest case. */
  readonly asOf?: string;
  /** When the worker received it, used as an "assumed" as-of. */
  readonly receivedAt?: string;
  readonly sourceId: string;
  readonly tenant: string;
}

export interface ForecastSource {
  readonly settlements: Money;
  readonly on: CivilDate;
  readonly sourceId: string;
  readonly tenant: string;
}

export interface AmountSource {
  readonly amount: Money;
  readonly sourceId: string;
  readonly tenant: string;
  /** The invoice number, so dependency is structural, never free text. */
  readonly invoiceId?: string;
}

export interface SourceState {
  readonly tenant: string;
  /** Today's bank feed, if it has arrived. */
  readonly bank?: BalanceSource | null;
  /** The last bank figure before the feed went quiet, for a conservative bound. */
  readonly lastBank?: BalanceSource | null;
  /** Known debits not yet in the bank feed; used for the bound. */
  readonly pendingDebits?: readonly DatedAmount[];
  /** A balance Nadia typed in; never bank-verified. */
  readonly ownerBalance?: BalanceSource | null;
  readonly forecast?: ForecastSource | null;
  readonly invoice?: AmountSource | null;
  readonly paymentRun?: AmountSource | null;
  readonly payroll: Money;
  readonly payday: CivilDate;
}

export interface ProposedOption {
  readonly id: string;
  readonly description: string;
  readonly kind: "pay" | "ask";
  readonly payment?: DatedAmount;
  /** The model may set these, but code derives them again and never trusts a false. */
  readonly dependsOnForecast?: boolean;
  readonly dependsOnInvoice?: boolean;
  readonly invoiceId?: string;
}

export interface VerifiedOption {
  readonly id: string;
  readonly description: string;
  readonly ok: true;
  /** False for a provisional option: an approval records intent only. */
  readonly executable: boolean;
  readonly provisional: boolean;
  readonly figures: {
    readonly payroll: string;
    readonly payrollCovered: boolean | "unverified";
    readonly balanceOnPayday?: string;
    readonly projectedBeforePayment?: string;
    readonly projectedAfterPayment?: string;
    /** The minimum balance at which this option would pass, when unverified. */
    readonly threshold?: string;
  };
  readonly labels: string[];
  readonly sources: string[];
}

export interface DroppedOption {
  readonly id: string;
  readonly description: string;
  readonly ok: false;
  readonly reasons: string[];
}

export interface VerifyOutcome {
  readonly balance: {
    readonly amount: string;
    readonly sourceId: string;
    readonly asOf: string;
    readonly verified: boolean;
  } | null;
  readonly verified: VerifiedOption[];
  readonly dropped: DroppedOption[];
  readonly message: string;
  readonly question?: string;
}

function usable<T extends { tenant: string }>(source: T | null | undefined, tenant: string): T | null {
  return source && source.tenant === tenant ? source : null;
}

function sameAmount(a: Money, b: Money): boolean {
  return a.currency === b.currency && compare(a, b) === 0;
}

function maxMoney(a: Money, b: Money): Money {
  return compare(a, b) >= 0 ? a : b;
}

function minMoney(a: Money, b: Money): Money {
  return compare(a, b) <= 0 ? a : b;
}

function zero(currency: Money["currency"]): Money {
  return money(0, currency);
}

function asOfText(source: BalanceSource): { text: string; assumed: boolean } {
  if (source.asOf) return { text: source.asOf, assumed: false };
  if (source.receivedAt) return { text: source.receivedAt, assumed: true };
  return { text: "an unknown time", assumed: true };
}

/**
 * The minimum opening balance at which an option passes both the payroll
 * rule and a non-negative balance after payment.
 */
function requiredOpening(input: {
  payment?: DatedAmount;
  payroll: Money;
  payday: CivilDate;
  forecast: ForecastSource | null;
  needsForecast: boolean;
}): Money {
  const currency = input.payroll.currency;
  const payment = input.payment?.amount ?? zero(currency);
  const date = input.payment?.date ?? input.payday;
  const settlements = input.needsForecast && input.forecast ? input.forecast.settlements : zero(currency);
  const settlementsOn = input.needsForecast && input.forecast ? input.forecast.on : null;

  const inflowsByPayday =
    settlementsOn && compareDates(settlementsOn, input.payday) <= 0 ? settlements : zero(currency);
  const payrollNeed =
    compareDates(date, input.payday) <= 0
      ? subtract({ ...input.payroll, minor: input.payroll.minor + payment.minor }, inflowsByPayday)
      : input.payroll;

  const inflowsByPayment =
    settlementsOn && compareDates(settlementsOn, date) <= 0 ? settlements : zero(currency);
  const payrollBeforePayment =
    compareDates(input.payday, date) <= 0 ? input.payroll : zero(currency);
  const nonNegativeNeed = subtract(
    { ...payment, minor: payment.minor + payrollBeforePayment.minor },
    inflowsByPayment,
  );

  return maxMoney(maxMoney(payrollNeed, nonNegativeNeed), zero(currency));
}

/** Verify every proposed option against the sources; only checked options survive. */
export function verifyOptions(
  proposed: readonly ProposedOption[],
  sources: SourceState,
): VerifyOutcome {
  const bank = usable(sources.bank, sources.tenant);
  const owner = usable(sources.ownerBalance, sources.tenant);
  const lastBank = usable(sources.lastBank, sources.tenant);
  const forecast = usable(sources.forecast, sources.tenant);
  const invoice = usable(sources.invoice, sources.tenant);
  const paymentRun = usable(sources.paymentRun, sources.tenant);

  const balanceSource = bank ?? owner;
  if (!balanceSource) {
    // Bank-feed rule first: no balance, no options, no estimate.
    return {
      balance: null,
      verified: [],
      dropped: proposed.map((option) => ({
        id: option.id,
        description: option.description,
        ok: false,
        reasons: ["the bank feed is late, so the balance is unverified"],
      })),
      message:
        "The bank feed is late, so I can't verify the balance. I'm not offering any payment or forecast options yet.",
      question: "What is the current balance, and as of what time?",
    };
  }

  const verifiedBalance = bank !== null;
  const asOf = asOfText(balanceSource);
  const labels: string[] = [];
  if (!verifiedBalance) {
    labels.push(
      `Based on balance entered by Nadia at ${asOf.text}${asOf.assumed ? " (assumed)" : ""}, not bank-verified`,
    );
    labels.push("Provisional: it cannot be executed until the bank confirms the balance");
    if (lastBank) {
      const debits = (sources.pendingDebits ?? []).reduce(
        (total, row) => subtract(total, row.amount),
        zero(lastBank.balance.currency),
      );
      const derived = { ...lastBank.balance, minor: lastBank.balance.minor + debits.minor };
      const bound = minMoney(balanceSource.balance, derived);
      labels.push(
        `Bound used: ${formatAmount(bound)} (the lower of Nadia's figure and the last bank balance less known debits; a debit may be counted twice)`,
      );
    }
  }

  const mismatch =
    invoice && paymentRun && !sameAmount(invoice.amount, paymentRun.amount)
      ? { invoice: invoice.amount, run: paymentRun.amount }
      : null;

  const verified: VerifiedOption[] = [];
  const dropped: DroppedOption[] = [];
  const questions: string[] = [];

  for (const option of proposed) {
    const reasons: string[] = [];

    const usesInvoice =
      option.dependsOnInvoice === true ||
      (option.invoiceId !== undefined && option.invoiceId === invoice?.invoiceId);

    if (usesInvoice) {
      if (!invoice) {
        reasons.push("MF-2291's amount has no source, so I can't check it");
      } else if (mismatch) {
        reasons.push(
          `the invoice says ${formatAmount(mismatch.invoice)} but the payment run says ` +
            `${formatAmount(mismatch.run)}; Nadia must say which is right`,
        );
        questions.push(
          `MF-2291 is ${formatAmount(mismatch.invoice)} on the invoice and ` +
            `${formatAmount(mismatch.run)} in the payment run. Which amount is correct?`,
        );
      }
    }

    // Dependency is derived by code: a payment after the forecast date needs it,
    // and with no forecast, a payment after payday does too. A model's false is ignored.
    const paymentDate = option.payment?.date;
    const needsForecast =
      option.dependsOnForecast === true ||
      (paymentDate !== undefined &&
        ((forecast !== null && compareDates(paymentDate, forecast.on) > 0) ||
          (forecast === null && compareDates(paymentDate, sources.payday) > 0)));

    if (needsForecast && !forecast) {
      reasons.push("the cash forecast is missing, so I dropped this option");
      questions.push("What is the expected card settlement, and on what date?");
    }

    let figures: VerifiedOption["figures"] | null = null;
    if (reasons.length === 0) {
      const inflows: DatedAmount[] =
        needsForecast && forecast
          ? [{ amount: forecast.settlements, date: forecast.on, sourceId: forecast.sourceId }]
          : [];
      const window: LedgerWindow = {
        opening: balanceSource.balance,
        payday: sources.payday,
        payroll: sources.payroll,
        payments: option.payment ? [option.payment] : [],
        inflows,
      };
      const check = payrollCheck(window);
      const after = projectedBalance(window, option.payment?.date ?? sources.payday);

      if (!check.covered) {
        reasons.push(
          `paying ${formatAmount(option.payment?.amount ?? zero(sources.payroll.currency))} on ` +
            `${formatCivilDate(option.payment?.date ?? sources.payday)} would leave ` +
            `${formatAmount(check.balanceOnPayday)} on payday, below payroll ` +
            `${formatAmount(check.payroll)}`,
        );
      } else if (after.minor < 0) {
        reasons.push(
          `the balance after payment would be ${formatAmount(after)}, below zero`,
        );
      } else if (verifiedBalance) {
        const before = projectedBalance(
          { ...window, payments: [] },
          option.payment?.date ?? sources.payday,
        );
        figures = {
          payroll: formatAmount(check.payroll),
          payrollCovered: true,
          balanceOnPayday: formatAmount(check.balanceOnPayday),
          projectedBeforePayment: formatAmount(before),
          projectedAfterPayment: formatAmount(after),
        };
      } else {
        // No verdict from a typed balance: show what would have to be true.
        const threshold = requiredOpening({
          payment: option.payment,
          payroll: sources.payroll,
          payday: sources.payday,
          forecast,
          needsForecast,
        });
        figures = {
          payroll: formatAmount(sources.payroll),
          payrollCovered: "unverified",
          threshold: formatAmount(threshold),
        };
      }
    }

    if (reasons.length > 0 || !figures) {
      dropped.push({
        id: option.id,
        description: option.description,
        ok: false,
        reasons: reasons.length > 0 ? reasons : ["no figure could be checked"],
      });
      continue;
    }

    const optionSources = [balanceSource.sourceId];
    if (needsForecast && forecast) optionSources.push(forecast.sourceId);
    if (usesInvoice && invoice) optionSources.push(invoice.sourceId);
    if (usesInvoice && paymentRun) optionSources.push(paymentRun.sourceId);

    const optionLabels = [...labels];
    if (figures.threshold) {
      optionLabels.push(
        `This works only if the balance is at least ${figures.threshold} right now; the bank hasn't confirmed.`,
      );
    }

    verified.push({
      id: option.id,
      description: option.description,
      ok: true,
      executable: verifiedBalance,
      provisional: !verifiedBalance,
      figures,
      labels: optionLabels,
      sources: optionSources,
    });
  }

  const uniqueQuestions = [...new Set(questions)];
  const provisional = verified.filter((option) => option.provisional);
  const message =
    verified.length > 0
      ? provisional.length > 0
        ? `The bank feed is late, so ${provisional.length === 1 ? "this option is" : "these options are"} provisional: ` +
          `the balance Nadia gave is not bank-verified, and nothing can be executed until it is.`
        : `${verified.length} option${verified.length === 1 ? "" : "s"} checked by code.` +
          (dropped.length > 0 ? ` ${dropped.length} dropped with a reason.` : "")
      : dropped.length > 0
        ? "No option could be checked. I kept the reasons instead of showing a guess."
        : "Nothing to check yet.";

  return {
    balance: {
      amount: formatAmount(balanceSource.balance),
      sourceId: balanceSource.sourceId,
      asOf: asOf.text,
      verified: verifiedBalance,
    },
    verified,
    dropped,
    message,
    ...(uniqueQuestions.length > 0 ? { question: uniqueQuestions.join(" ") } : {}),
  };
}
