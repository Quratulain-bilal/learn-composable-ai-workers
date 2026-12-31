import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "yaml";
import { OutcomeContract } from "../src/field/outcome-contract";

const contractPath = process.argv[2] ?? "field/OUTCOME-CONTRACT.yaml";
const recordsPath = process.argv[3] ?? "field/pilot-records.json";
const outPath = process.argv[4] ?? "field/RESULTS.md";

const contract = OutcomeContract.parse(parse(readFileSync(contractPath, "utf8")));
const records = JSON.parse(readFileSync(recordsPath, "utf8"));

const contractTs = Date.parse(contract.contractCommittedAt);
const pilotTs = Date.parse(contract.pilotStartedAt);
if (Number.isNaN(contractTs) || Number.isNaN(pilotTs)) throw new Error("invalid timestamps");
if (contractTs > pilotTs) throw new Error("contract committed after pilot started");

// also refuse if contract appears changed after pilot start via passed-in record stamp
if (records.contractCommittedAt && records.contractCommittedAt !== contract.contractCommittedAt) {
  throw new Error("contract changed after pilot started");
}

const m = records.measures;
const lines = [];
lines.push(`# RESULTS.md — ${contract.pilotName}`);
lines.push("");
lines.push(`> Generated from records by scripts/outcome-report.ts. Simulation evidence.`);
lines.push("");
lines.push(`## Contract`);
lines.push(`- Primary measure: ${contract.target.primaryMeasure} target=${contract.target.targetValue} baseline=${contract.baseline.metrics[contract.target.primaryMeasure]}`);
lines.push(`- Decision window: ${contract.target.decisionWindowDays} days`);
lines.push(`- Guardrails: ${contract.guardrails.map(g=>g.id).join(", ")}`);
lines.push("");
lines.push(`## Measures (reported separately)`);
lines.push(`| Measure | Value | Source | Comparison |`);
lines.push(`|---|---:|---|---|`);
for (const row of [
  ["access", m.access, "pilot records", "n/a"],
  ["use", m.use, "pilot records", "n/a"],
  ["acceptance", m.acceptance, "pilot records", ">=80% target"],
  ["correction_burden_minutes", m.correction_burden_minutes, "pilot records", "lower is better"],
  ["interruption_alerts_per_clerk_per_day", m.interruption_alerts_per_clerk_per_day, "pilot records", `<= ${contract.guardrails.find(g=>g.metric==='alerts_per_clerk_per_day')?.limit ?? 'budget'}`],
  ["alerts_worth_it_pct", m.alerts_worth_it_pct, "pilot records", "higher is better"],
  ["alerts_read_pct", m.alerts_read_pct, "pilot records", "higher is better"],
  ["business_outcome_exception_minutes_avg", m.business_outcome_exception_minutes_avg, "pilot records", `target ${contract.target.targetValue}`],
  ["cost_usd_per_exception", m.cost_usd_per_exception, "pilot records + model usage", "includes idle"],
]) {
  lines.push(`| ${row[0]} | ${row[1]} | ${row[2]} | ${row[3]} |`);
}
lines.push("");
const guardrailBreached = (m.wrong_payments ?? 0) > 0 || (m.bank_detail_or_payment_release_by_worker ?? 0) > 0 || (m.interruption_alerts_per_clerk_per_day ?? 99) > 6;
const targetMet = (m.business_outcome_exception_minutes_avg ?? 999) <= Number(contract.target.targetValue) && (m.acceptance ?? 0) >= 0.8;
const recommendation = guardrailBreached ? "STOP" : (targetMet ? "EXPAND" : "REVISE");
lines.push(`## Recommendation`);
lines.push(`- ${recommendation} (guardrailBreached=${guardrailBreached}, targetMet=${targetMet})`);
lines.push(`- Rule: stop means stop if any guardrail crossed.`);
writeFileSync(outPath, lines.join("\n") + "\n");
console.log("wrote", outPath);
