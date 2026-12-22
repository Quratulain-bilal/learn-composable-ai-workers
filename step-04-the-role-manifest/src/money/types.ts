/**
 * Money and dates are computed here, never by a model (rail 3).
 * Money is an integer in minor units (paisa for PKR) with its currency;
 * a fraction of a rupee is refused at the boundary, never rounded.
 */

export type Currency = "PKR" | "AED";

export interface Money {
  /** Integer minor units (1 PKR = 100 paisa). Never a float. */
  readonly minor: number;
  readonly currency: Currency;
}

/** A civil date in the user's time zone, with no time and no offset. */
export interface CivilDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

/** Where a figure came from: a source ID and, when it matters, its as-of time. */
export interface SourceRef {
  readonly sourceId: string;
  readonly tenant: string;
  readonly asOf?: string;
}

export type MoneyErrorCode =
  | "invalid_amount"
  | "fractional_rupee"
  | "currency_mismatch"
  | "invalid_date";

export class MoneyError extends Error {
  constructor(
    readonly code: MoneyErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "MoneyError";
  }
}
