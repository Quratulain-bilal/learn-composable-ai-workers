/**
 * The supplier statement (step 13): the page confirms, code decides. The
 * supplier, period, currency and account are what the worker asked for - the
 * page can only agree or be refused. Extraction comes only from the
 * statement table's region (text outside it never reaches the extractor), the
 * columns are read by label (never by position), and the chain, totals and
 * layout fingerprint are checked before anything is believed.
 *
 * Quiet is a result only when the statement is valid *and* matches the
 * record positively. A parse, login or fingerprint failure is an item.
 */

export interface ExtractedStatementPage {
  /** The table region's text only; the caller never passes the rest. */
  readonly regionText: string;
  readonly headers: readonly string[];
  readonly rows: ReadonlyArray<{
    readonly date: string;
    readonly description: string;
    readonly debitMinor?: number;
    readonly creditMinor?: number;
    readonly balanceMinor: number;
  }>;
  readonly periodLabel: string;
  readonly supplierLabel: string;
  readonly currencyLabel: string;
  readonly accountLabel: string;
  readonly pageTotals?: { debitMinor: number; creditMinor: number; balanceMinor: number };
}

export interface StatementRecord {
  readonly supplier: string;
  readonly period: string; // the one the worker asked for
  readonly currency: string;
  readonly accountCode: string;
  /** Our own record: the previous statement's closing balance. */
  readonly previousClosingMinor: number;
  /** Our record of what this period should close at (from the payment run). */
  readonly expectedClosingMinor: number;
}

export type StatementRefusal =
  | "period_mismatch"
  | "supplier_mismatch"
  | "currency_mismatch"
  | "account_mismatch"
  | "column_labels"
  | "line_outside_period"
  | "opening_chain_broken"
  | "totals_do_not_reconcile"
  | "page_totals_differ"
  | "layout_changed";

export interface StatementResult {
  readonly quiet: boolean;
  readonly refusal?: StatementRefusal;
  readonly item?: string;
  readonly closingMinor?: number;
}

const REQUIRED_LABELS = ["Debit", "Credit", "Balance"] as const;

/** Stable hash of the table's skeleton: header labels set + row shape. */
export function layoutFingerprint(page: ExtractedStatementPage): string {
  const skeleton = JSON.stringify({
    headers: [...page.headers].sort(),
    columns: page.rows.length > 0 ? Object.keys(page.rows[0] ?? {}).sort() : [],
  });
  let hash = 0x811c9dc5;
  for (let i = 0; i < skeleton.length; i++) {
    hash ^= skeleton.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

export function checkStatement(input: {
  page: ExtractedStatementPage;
  record: StatementRecord;
  knownGoodFingerprint: string;
  periodStart: string;
  periodEnd: string;
}): StatementResult {
  const { page, record } = input;

  // The page confirms what code asked for; it cannot introduce a value.
  if (page.periodLabel !== record.period) {
    return { quiet: false, refusal: "period_mismatch", item: `Portal period ${page.periodLabel} != ${record.period}` };
  }
  if (page.supplierLabel !== record.supplier) {
    return { quiet: false, refusal: "supplier_mismatch", item: "Portal supplier mismatch" };
  }
  if (page.currencyLabel !== record.currency) {
    return { quiet: false, refusal: "currency_mismatch", item: "Portal currency mismatch" };
  }
  if (page.accountLabel !== record.accountCode) {
    return { quiet: false, refusal: "account_mismatch", item: "Portal account mismatch" };
  }

  // Columns by label, never by position: a swap or a new column is refused.
  const labels = page.headers.map((h) => h.trim());
  const missing = REQUIRED_LABELS.filter((l) => !labels.includes(l));
  const duplicated = REQUIRED_LABELS.filter((l) => labels.filter((h) => h === l).length > 1);
  const unknown = labels.filter(
    (l) => !["Date", "Description", ...REQUIRED_LABELS].includes(l),
  );
  if (missing.length > 0 || duplicated.length > 0 || unknown.length > 0) {
    return { quiet: false, refusal: "column_labels", item: "Statement columns changed - check the portal" };
  }

  // Every line date is inside the requested period.
  for (const row of page.rows) {
    const day = row.date.slice(0, 10);
    if (day < input.periodStart || day > input.periodEnd) {
      return { quiet: false, refusal: "line_outside_period", item: `Line dated ${day} is outside ${record.period}` };
    }
  }

  // The chain is our record's, not the page's: opening = last closing.
  const debit = page.rows.reduce((s, r) => s + (r.debitMinor ?? 0), 0);
  const credit = page.rows.reduce((s, r) => s + (r.creditMinor ?? 0), 0);
  const opening = page.rows[0] !== undefined
    ? page.rows[0].balanceMinor - (page.rows[0].debitMinor ?? 0) + (page.rows[0].creditMinor ?? 0)
    : record.previousClosingMinor;
  if (opening !== record.previousClosingMinor) {
    return { quiet: false, refusal: "opening_chain_broken", item: `Opening ${opening} != previous closing ${record.previousClosingMinor}` };
  }

  const closing = opening + debit - credit;
  const lastBalance = page.rows[page.rows.length - 1]?.balanceMinor;
  if (lastBalance !== undefined && lastBalance !== closing) {
    return { quiet: false, refusal: "totals_do_not_reconcile", item: "Statement lines do not add up to its closing balance" };
  }
  if (page.pageTotals !== undefined) {
    if (
      page.pageTotals.debitMinor !== debit ||
      page.pageTotals.creditMinor !== credit ||
      page.pageTotals.balanceMinor !== closing
    ) {
      return { quiet: false, refusal: "page_totals_differ", item: "The page's totals row differs from the computed totals" };
    }
  }

  // The layout fingerprint: a redesigned page is an item even when every
  // number checks out - the one false alarm on a redesign is the right price.
  if (layoutFingerprint(page) !== input.knownGoodFingerprint) {
    return { quiet: false, refusal: "layout_changed", item: "Portal layout badla - is run ko nahi padha ja raha" };
  }

  // Quiet only when the record positively agrees; a difference is one item
  // with both numbers.
  if (closing !== record.expectedClosingMinor) {
    return {
      quiet: false,
      item: `Farq: page ${closing} vs record ${record.expectedClosingMinor} (${record.supplier} ${record.period})`,
      closingMinor: closing,
    };
  }
  return { quiet: true, closingMinor: closing };
}
