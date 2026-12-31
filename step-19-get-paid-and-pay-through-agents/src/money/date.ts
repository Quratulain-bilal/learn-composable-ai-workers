import { MoneyError, type CivilDate } from "./types.ts";

/** Pakistan time is UTC+5 all year; there is no daylight saving. */
export const PAKISTAN_OFFSET_MINUTES = 300;
const DAY_MS = 86_400_000;

function pad(value: number, width: number): string {
  return String(value).padStart(width, "0");
}

export function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

export function daysInMonth(year: number, month: number): number {
  const lengths = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return lengths[month - 1] ?? 0;
}

export function isRealDate(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1) return false;
  return day <= daysInMonth(year, month);
}

export function civilDate(year: number, month: number, day: number): CivilDate {
  if (!isRealDate(year, month, day)) {
    throw new MoneyError(
      "invalid_date",
      `that date does not exist: ${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`,
    );
  }
  return { year, month, day };
}

/** Parse a calendar date (YYYY-MM-DD). 30 February and 29 February 2027 are refused. */
export function parseCivilDate(text: string): CivilDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!match) {
    throw new MoneyError("invalid_date", `not a date I can read (YYYY-MM-DD): ${text}`);
  }
  return civilDate(Number(match[1]), Number(match[2]), Number(match[3]));
}

export function formatCivilDate(date: CivilDate): string {
  return `${pad(date.year, 4)}-${pad(date.month, 2)}-${pad(date.day, 2)}`;
}

/** Days since 1970-01-01 for arithmetic that never rolls 30 February forward. */
export function epochDay(date: CivilDate): number {
  return Math.floor(Date.UTC(date.year, date.month - 1, date.day) / DAY_MS);
}

export function fromEpochDay(day: number): CivilDate {
  const at = new Date(day * DAY_MS);
  return {
    year: at.getUTCFullYear(),
    month: at.getUTCMonth() + 1,
    day: at.getUTCDate(),
  };
}

export function addDays(date: CivilDate, days: number): CivilDate {
  return fromEpochDay(epochDay(date) + days);
}

export function compareDates(a: CivilDate, b: CivilDate): number {
  return epochDay(a) === epochDay(b) ? 0 : epochDay(a) < epochDay(b) ? -1 : 1;
}

/** 0 = Sunday. */
export function weekday(date: CivilDate): number {
  return new Date(epochDay(date) * DAY_MS).getUTCDay();
}

export function isWeekend(date: CivilDate): boolean {
  const day = weekday(date);
  return day === 0 || day === 6;
}

/** The same date, or the Friday before a weekend. No holiday calendar is assumed. */
export function workingDayOnOrBefore(date: CivilDate): CivilDate {
  let current = date;
  for (let i = 0; i < 7 && isWeekend(current); i++) current = addDays(current, -1);
  return current;
}

/** Payroll is paid on the 5th, or the working day before it (the reference day's rule). */
export function payrollDate(year: number, month: number): CivilDate {
  return workingDayOnOrBefore(civilDate(year, month, 5));
}

/** 30-day terms: the due date is the invoice date plus the terms, in calendar days. */
export function dueDate(invoiceDate: CivilDate, termsDays: number): CivilDate {
  return addDays(invoiceDate, termsDays);
}

export interface PakistanTime {
  date: CivilDate;
  hour: number;
  minute: number;
  second: number;
  offsetMinutes: number;
}

/** An instant (with an offset, or a Date) read on the Pakistan clock. */
export function toPakistan(instant: string | Date): PakistanTime {
  const ms = typeof instant === "string" ? Date.parse(instant) : instant.getTime();
  if (Number.isNaN(ms)) {
    throw new MoneyError("invalid_date", `not an instant I can read: ${String(instant)}`);
  }
  const shifted = new Date(ms + PAKISTAN_OFFSET_MINUTES * 60_000);
  return {
    date: {
      year: shifted.getUTCFullYear(),
      month: shifted.getUTCMonth() + 1,
      day: shifted.getUTCDate(),
    },
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
    offsetMinutes: PAKISTAN_OFFSET_MINUTES,
  };
}

/** The Pakistan calendar date of an instant (the Dubai invoice's date can differ). */
export function pakistanDateOf(instant: string | Date): CivilDate {
  return toPakistan(instant).date;
}

export const TRANSFER_CUTOFF_HOUR = 15;

export type TransferState = "future" | "open" | "closed" | "past";

/**
 * Whether a same-day transfer for `date` can still be submitted at `now`.
 * The cut-off is 15:00 Pakistan time, computed from the clock by code.
 */
export function transferState(date: CivilDate, now: string | Date): TransferState {
  const local = toPakistan(now);
  const order = compareDates(date, local.date);
  if (order > 0) return "future";
  if (order < 0) return "past";
  return local.hour < TRANSFER_CUTOFF_HOUR ? "open" : "closed";
}

/** Same-day transfer is possible only before 15:00; a future date is always possible. */
export function canTransferOn(date: CivilDate, now: string | Date): boolean {
  const state = transferState(date, now);
  return state === "future" || state === "open";
}
