/**
 * The weekly pipeline report (step 48): the pipeline by segment and stage
 * from the outreach tracker, and CAC by channel against the step 41
 * baseline. Reads the tracker only - no prospect details are printed.
 *
 * Run from venture/product: node scripts/pipeline-report.mjs
 */

import { readFileSync } from "node:fs";

const TRACKER = new URL("../../evidence/channel/outreach-tracker.csv", import.meta.url);
const lines = readFileSync(TRACKER, "utf8").split(/\r?\n/).filter(Boolean);
const header = lines[0].split(",");
const rows = lines.slice(1).map((line) => {
  const cells = line.split(",");
  return Object.fromEntries(header.map((h, i) => [h, cells[i] ?? ""]));
});

// Tracker status -> pipeline stage (the playbook's stage names).
const stageOf = (status) => {
  const s = status.trim();
  if (s === "new" || s === "") return "first-contact";
  if (s.startsWith("ask-again")) return "replied";
  if (s === "yes-conditional" || s.startsWith("accepted")) return "pilot-agreed";
  if (s === "signed") return "close-signed";
  if (s === "paying") return "paying";
  // Any real answer that is not a yes is still a reply, except an explicit no.
  if (s.startsWith("no")) return "closed-no";
  return "replied";
};

const bySegment = {};
for (const row of rows) {
  const segment = row.segment || "unknown";
  const stage = stageOf(row.status);
  bySegment[segment] ??= {};
  bySegment[segment][stage] = (bySegment[segment][stage] ?? 0) + 1;
}

console.log("Pipeline by segment and stage");
console.log(JSON.stringify(bySegment, null, 2));

// CAC by channel, against step 41's baseline.
// Baseline (step 41, unit-economics.md): walk-in = 20 founder hours at an
// ASSUMED $10/hour = $200 for 2 pilot customers = $100 per pilot customer.
const baseline = { channel: "walk-in bazaar", cacUsd: 100, how: "assumed founder rate; 2 pilots" };
const bookkeeper = {
  channel: "bookkeeper referral (step 41's chosen channel)",
  cacUsd: null,
  how: "cash and founder hours not yet tracked for this channel - pending, not guessed",
};
console.log("\nCAC by channel");
console.log(JSON.stringify({ baseline, bookkeeper }, null, 2));

const rowsForChannel = rows.filter((r) => r.segment === "bookkeeper").length;
console.log(`\nbookkeeper contacts in the tracker: ${rowsForChannel}`);
console.log("No revenue is claimed: no paying customer yet, so CAC is pending for the bookkeeper channel.");
