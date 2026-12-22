/**
 * The weekly metrics brief (step 42): the numbers that matter, the one that
 * moved most and anything over a threshold - built by the worker on a
 * schedule, read by the founders, and it never shows a customer's name.
 *
 * buildBrief is pure (tested in memory); BriefDO persists the last two weeks
 * so next week knows what moved. The cron fills each number from a real
 * source or passes a named reason to `missing` - never a guessed number.
 */

import type { UsageRow } from "../usage";

export interface WeeklyNumbers {
  week: string; // YYYY-MM-DD (the Monday)
  shopsClosedOnTime: number | null;
  openExceptions: number | null;
  costPerCloseUsd: string | null; // exact decimal, e.g. "4.80"
  newCustomersFromChannel: number | null;
  payingCustomers: number | null;
}

/** Thresholds: anything over these is called out. Kept in step with metrics.md. */
export const THRESHOLDS = {
  openExceptions: 10,
  costPerCloseUsd: 5,
} as const;

export interface MovedMost {
  name: string;
  from: number;
  to: number;
  changePct: number;
}

export interface Brief {
  week: string;
  numbers: WeeklyNumbers;
  movedMost: MovedMost | null;
  overThreshold: string[];
  text: string;
  /** Why a number is missing, when it is (never a guessed number). */
  missing: Record<string, string>;
}

const METRICS: Array<{ key: keyof Omit<WeeklyNumbers, "week">; label: string }> = [
  { key: "shopsClosedOnTime", label: "shops closed on time" },
  { key: "openExceptions", label: "open exceptions" },
  { key: "costPerCloseUsd", label: "cost per close (USD)" },
  { key: "newCustomersFromChannel", label: "new customers from the channel" },
  { key: "payingCustomers", label: "paying customers" },
];

function asNumber(v: number | string | null): number | null {
  if (v === null) return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function shown(v: number | string | null): string {
  return v === null ? "no data yet" : String(v);
}

export function buildBrief(
  current: WeeklyNumbers,
  previous: WeeklyNumbers | null,
  missing: Record<string, string> = {},
): Brief {
  const movedMost = (() => {
    if (!previous) return null;
    let best: MovedMost | null = null;
    for (const { key, label } of METRICS) {
      const from = asNumber(previous[key]);
      const to = asNumber(current[key]);
      if (from === null || to === null || from === 0) continue;
      const changePct = Math.round(((to - from) / Math.abs(from)) * 1000) / 10;
      if (!best || Math.abs(changePct) > Math.abs(best.changePct)) {
        best = { name: label, from, to, changePct };
      }
    }
    return best;
  })();

  const overThreshold: string[] = [];
  if (current.openExceptions !== null && current.openExceptions > THRESHOLDS.openExceptions) {
    overThreshold.push(`open exceptions ${current.openExceptions} is over ${THRESHOLDS.openExceptions}`);
  }
  const cost = asNumber(current.costPerCloseUsd);
  if (cost !== null && cost > THRESHOLDS.costPerCloseUsd) {
    overThreshold.push(`cost per close $${cost.toFixed(2)} is over $${THRESHOLDS.costPerCloseUsd.toFixed(2)}`);
  }

  const lines = [
    `Ledger Desk - week of ${current.week}`,
    "",
    ...METRICS.map(({ key, label }) => `${label}: ${shown(current[key])}`),
    "",
    movedMost
      ? `Moved most: ${movedMost.name} ${movedMost.from} -> ${movedMost.to} (${movedMost.changePct >= 0 ? "+" : ""}${movedMost.changePct}%)`
      : "Moved most: no previous week to compare yet",
    `Over the threshold: ${overThreshold.length ? overThreshold.join("; ") : "none"}`,
    ...(Object.keys(missing).length
      ? ["", "Missing (never guessed):", ...Object.entries(missing).map(([k, why]) => `- ${k}: ${why}`)]
      : []),
    "",
    "No customer names appear in this brief.",
  ];

  return {
    week: current.week,
    numbers: current,
    movedMost,
    overThreshold,
    text: lines.join("\n"),
    missing,
  };
}

/** Monday of this week, as YYYY-MM-DD. */
export function mondayOf(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay(); // 0 Sunday .. 6 Saturday
  const back = day === 0 ? 6 : day - 1;
  d.setUTCDate(d.getUTCDate() - back);
  return d.toISOString().slice(0, 10);
}

/**
 * How many shops closed on time this week, counted from persisted usage rows.
 *
 * Definition, set 2026-12-12 - before any close had run through the persisted
 * path, so the bar is not readjusted to fit data: a close of month M is *on time* when its accepted `monthly_close_complete` row lands in this week
 * **and** on or before the 7th of M+1 (the week the close is scheduled to
 * run; the cron starts the month's close in the first days of the next
 * month). A completion whose job month cannot be read from the row's job id
 * (`company:<cid>:close:<yyyy-mm>` or `company_<cid>_close_<yyyy-mm>`) is
 * never counted - no date, no claim.
 */
export function closedOnTimeFromRows(rows: UsageRow[], week: string): number {
  const weekStart = Date.parse(`${week}T00:00:00Z`);
  if (Number.isNaN(weekStart)) return 0;
  const weekEnd = weekStart + 7 * 24 * 60 * 60 * 1000;
  const onTime = new Set<string>();
  for (const row of rows) {
    if (row.kind !== "close" || row.name !== "monthly_close_complete" || row.outcome !== "accepted") {
      continue;
    }
    const at = Date.parse(row.at);
    if (Number.isNaN(at) || at < weekStart || at >= weekEnd) continue;
    const match = /close[:_](\d{4}-\d{2})$/.exec(row.jobId ?? "");
    if (!match?.[1]) continue;
    const [year, month] = match[1].split("-").map(Number);
    if (year === undefined || month === undefined) continue;
    // Through the 7th of the following month (Date.UTC rolls December into January).
    const deadline = Date.UTC(year, month, 8);
    if (at < deadline) onTime.add(row.companyId);
  }
  return onTime.size;
}

export interface WhatsAppSendEnv {
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_ID?: string;
  WHATSAPP_API_VERSION?: string;
  FOUNDER_WHATSAPP?: string;
}

/**
 * Deliver the brief to the founders by the WhatsApp Cloud API when it is
 * configured; false means "stored, not delivered" - never a silent success.
 */
export async function deliverWhatsApp(
  env: WhatsAppSendEnv,
  text: string,
): Promise<boolean> {
  const token = env.WHATSAPP_ACCESS_TOKEN;
  const from = env.WHATSAPP_PHONE_ID;
  const version = env.WHATSAPP_API_VERSION;
  const to = env.FOUNDER_WHATSAPP;
  if (!token || !from || !version || !to) return false;
  const res = await fetch(`https://graph.facebook.com/${version}/${from}/messages`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body: text },
    }),
  });
  return res.ok;
}
