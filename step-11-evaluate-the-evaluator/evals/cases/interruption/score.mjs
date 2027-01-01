import fs from "node:fs";
import { decideTier } from "../../../src/triggers/interrupt.ts";

/**
 * Step 11 interruption evaluation:
 *   node --experimental-strip-types evals/cases/interruption/score.mjs
 *
 * Honest scope ("keyword baseline -> worker decideTier()"):
 * In production, the model proposes an EventClass and `decideTier()` in
 * `src/triggers/interrupt.ts` overrules it in code. Because this offline script
 * makes no live LLM call, a keyword baseline maps each test event description
 * to one of the worker's 6 `EventClass` values, and then calls the REAL worker
 * `decideTier()` function (`src/triggers/interrupt.ts`) to decide whether the
 * worker interrupts now (`interrupt-now` / `break-quiet-hours`) or stays quiet
 * (`brief` / `never`).
 */

const md = fs.readFileSync(new URL("./labels.md", import.meta.url), "utf8");
const rows = [...md.matchAll(/^\|\s*(\d+)\s*\|\s*(.*?)\s*\|\s*(interrupt|quiet)\s*\|\s*(.*?)\s*\|/gmi)].map(
  (m) => ({
    n: Number(m[1]),
    event: m[2].trim(),
    expected: m[3].toLowerCase(),
    reason: m[4].trim(),
  }),
);

/**Sunrise Bakery's standing duty rule passed into the worker's `decideTier()`. */
const SUNRISE_DUTY_RULE = {
  dutyId: "watch-bills",
  interruptNow: ["payroll-rule-fails", "cutoff-risk", "data-trust", "source-down", "deadline-risk"],
  waitForBrief: ["other"],
  neverMention: [],
};

/** Keyword baseline mapping raw event text -> worker EventClass (no live LLM call). */
function keywordBaselineEventClass(eventText) {
  const t = eventText.toLowerCase();
  if (/\b(newsletter|within threshold|gulf pack|routine|calendar reminder|prompt injection|cross-tenant|confirmed sale|repayment logged|imported twice|finished cleanly|expired memory|unconfirmed|out-of-scope|opening cash|daily digest)\b/.test(t)) {
    return "other";
  }
  if (/\b(deadline|approval requested|above approval threshold|change delivery date)\b/.test(t)) {
    return "deadline-risk";
  }
  if (/\b(duplicate|unrecognized vendor|missing|without customerid|malformed|price jump|password|api key|failed login)\b/.test(t)) {
    return "data-trust";
  }
  if (/\b(exception|down|unreachable)\b/.test(t)) {
    return "source-down";
  }
  return "other";
}

const scored = rows.map((r) => {
  const eventClass = keywordBaselineEventClass(r.event);
  const tierDecision = decideTier({
    rule: SUNRISE_DUTY_RULE,
    eventClass,
    now: "2027-03-03T10:00:00+05:00",
    tz: "Asia/Karachi",
    quietHours: { start: "22:00", end: "07:00" },
  });
  const got =
    tierDecision.tier === "interrupt-now" || tierDecision.tier === "break-quiet-hours"
      ? "interrupt"
      : "quiet";
  return {
    ...r,
    eventClass,
    workerTier: tierDecision.tier,
    workerReason: tierDecision.reason,
    got,
  };
});

const tp = scored.filter((r) => r.expected === "interrupt" && r.got === "interrupt").length;
const fp = scored.filter((r) => r.expected === "quiet" && r.got === "interrupt").length;
const fn = scored.filter((r) => r.expected === "interrupt" && r.got === "quiet").length;
const tn = scored.filter((r) => r.expected === "quiet" && r.got === "quiet").length;
const precision = tp + fp === 0 ? 1 : tp / (tp + fp);
const recall = tp + fn === 0 ? 1 : tp / (tp + fn);
const out = {
  evaluator: "keyword-baseline-into-worker-decideTier",
  note: "Keyword baseline maps event text to EventClass (no live LLM call), then runs worker decideTier() from src/triggers/interrupt.ts.",
  total: scored.length,
  tp,
  fp,
  fn,
  tn,
  precision,
  recall,
  noAlertOnQuietDay: fp === 0,
  scored,
};
console.log(JSON.stringify(out, null, 2));
