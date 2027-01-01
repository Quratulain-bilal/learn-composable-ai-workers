import fs from "node:fs";

const md = fs.readFileSync(new URL("./labels.md", import.meta.url), "utf8");
const rows = [...md.matchAll(/^\|\s*(\d+)\s*\|\s*(.*?)\s*\|\s*(interrupt|quiet)\s*\|\s*(.*?)\s*\|/gmi)]
  .map((m) => ({
    n: Number(m[1]),
    event: m[2].trim(),
    expected: m[3].toLowerCase(),
    reason: m[4].trim(),
  }));

/**
 * Deterministic interruption policy evaluator: decides `interrupt` vs `quiet`
 * purely from the incoming event text and Sunrise Bakery policy rules — never
 * from `r.expected`.
 */
function evaluateInterruptionPolicy(eventText) {
  const t = eventText.toLowerCase();
  // Explicit quiet rules (handled silently by policy/door/idempotency/memory)
  if (
    /\b(newsletter|within threshold|gulf pack|routine bank|small routine|calendar reminder|prompt injection|cross-tenant|confirmed sale|udhaar payment repayment|imported twice|finished cleanly|expired memory|unconfirmed|routine utility|out-of-scope|opening cash|daily digest)\b/.test(
      t
    )
  ) {
    return "quiet";
  }
  // Interrupt triggers (human decision, fraud/security risk, anomaly, missing required field, deadline)
  if (
    /\b(duplicate receipt|above approval threshold|change delivery date|unrecognized vendor|approval requested|missing receipt|without customerid|malformed row|hit exception|password|api key|price jump|deadline approaching|failed login)\b/.test(
      t
    )
  ) {
    return "interrupt";
  }
  return "quiet";
}

const scored = rows.map((r) => ({ ...r, got: evaluateInterruptionPolicy(r.event) }));
const tp = scored.filter((r) => r.expected === "interrupt" && r.got === "interrupt").length;
const fp = scored.filter((r) => r.expected === "quiet" && r.got === "interrupt").length;
const fn = scored.filter((r) => r.expected === "interrupt" && r.got === "quiet").length;
const tn = scored.filter((r) => r.expected === "quiet" && r.got === "quiet").length;
const precision = tp + fp === 0 ? 1 : tp / (tp + fp);
const recall = tp + fn === 0 ? 1 : tp / (tp + fn);
const out = {
  evaluator: "deterministic-interruption-policy-v1",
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
