/**
 * Schedules (step 6): when a duty's daily cron is due in the tenant's own
 * time zone, what quiet hours hold, and what a missed run owes after an
 * outage. Time is always the caller's `now` - never the wall clock - so the
 * tests are exact.
 */

export interface QuietHours {
  readonly start: string; // "HH:MM"
  readonly end: string;
}

export interface DailyCron {
  readonly minute: number;
  readonly hour: number;
}

/** Duties schedule daily: `m h * * *`. Anything else fails loudly. */
export function parseDailyCron(expr: string): DailyCron {
  const parts = expr.trim().split(/\s+/);
  const [minute, hour, dom, mon, dow] = parts;
  if (parts.length !== 5 || dom !== "*" || mon !== "*" || dow !== "*") {
    throw new Error(`only a daily cron (m h * * *) is supported, got: ${expr}`);
  }
  const m = Number(minute);
  const h = Number(hour);
  if (!Number.isInteger(m) || m < 0 || m > 59 || !Number.isInteger(h) || h < 0 || h > 23) {
    throw new Error(`not a valid daily cron: ${expr}`);
  }
  return { minute: m, hour: h };
}

function toMinutes(clock: string): number {
  const [h, m] = clock.split(":").map(Number);
  if (h === undefined || m === undefined || Number.isNaN(h) || Number.isNaN(m)) {
    throw new Error(`not an HH:MM clock time: ${clock}`);
  }
  return h * 60 + m;
}

export interface LocalParts {
  readonly date: string; // YYYY-MM-DD in the tenant's zone
  readonly hour: number;
  readonly minute: number;
}

/** The tenant's wall clock for an instant: Pakistan time for Sunrise Bakery. */
export function localParts(iso: string, tz: string): LocalParts {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (type: string): string => {
    const found = parts.find((p) => p.type === type);
    if (!found) throw new Error(`no ${type} for ${iso} in ${tz}`);
    return found.value;
  };
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    hour: Number(get("hour")),
    minute: Number(get("minute")),
  };
}

/** Quiet now? The window may cross midnight (22:00 to 07:00). */
export function isQuiet(local: LocalParts, quiet: QuietHours): boolean {
  const now = local.hour * 60 + local.minute;
  const start = toMinutes(quiet.start);
  const end = toMinutes(quiet.end);
  return start <= end ? now >= start && now < end : now >= start || now < end;
}

/**
 * The instant quiet hours end for a tenant that is quiet right now - as a
 * duration from `now`, exact for a wall-clock end within 24 hours
 * (Pakistan time has no DST).
 */
export function quietEndsAt(nowIso: string, tz: string, quiet: QuietHours): string {
  const local = localParts(nowIso, tz);
  const nowMinutes = local.hour * 60 + local.minute;
  const start = toMinutes(quiet.start);
  const end = toMinutes(quiet.end);
  let delta: number;
  if (start <= end) {
    delta = end - nowMinutes;
  } else {
    // Crosses midnight: the end is tomorrow's wall clock.
    delta = 24 * 60 - nowMinutes + end;
  }
  if (delta <= 0) delta += 24 * 60;
  return new Date(new Date(nowIso).getTime() + delta * 60_000).toISOString();
}

export interface ScheduleFire {
  readonly localDate: string;
  readonly at: string; // ISO instant
}

/** Every time a daily cron falls inside [from, to], in the tenant's zone. */
export function firesInWindow(
  schedules: readonly string[],
  tz: string,
  fromIso: string,
  toIso: string,
): ScheduleFire[] {
  const crons = schedules.map(parseDailyCron);
  const fires: ScheduleFire[] = [];
  const from = Date.parse(fromIso);
  const to = Date.parse(toIso);
  for (let t = from; t <= to; t += 60_000) {
    const iso = new Date(t).toISOString();
    const local = localParts(iso, tz);
    if (crons.some((c) => c.hour === local.hour && c.minute === local.minute)) {
      fires.push({ localDate: local.date, at: iso });
    }
  }
  return fires;
}

export interface CatchUpRun {
  /** One catch-up run per duty: the missed schedule's own identity. */
  readonly sourceEventId: string;
  readonly localDate: string;
  readonly late: true;
  readonly missed: readonly ScheduleFire[];
}

/**
 * After an outage, the schedules that fell inside it owe one late run per
 * duty - not one per missed minute, and nothing when nothing was missed.
 * The run wears the schedule's own key (`sched:<localDate>`), so a later
 * redelivery of the same day's schedule is a duplicate, not a second run.
 */
export function catchUpRun(
  schedules: readonly string[],
  tz: string,
  outageFromIso: string,
  outageToIso: string,
): CatchUpRun | null {
  const missed = firesInWindow(schedules, tz, outageFromIso, outageToIso);
  const first = missed[0];
  if (!first) return null;
  const localDate = first.localDate;
  return {
    sourceEventId: `sched:${localDate}`,
    localDate,
    late: true,
    missed,
  };
}
