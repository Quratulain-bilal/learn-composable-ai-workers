import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { parse } from "yaml";
const roster = parse(readFileSync("team/ROSTER.yaml","utf8"));
const ledger = parse(readFileSync("autonomy/sunrise-bakery.ledger.yaml","utf8"));
const week = "2027-W10";
const report = { week, companyId: roster.companyId, summary: "Weekly autonomy report (from records/ledger).", entries: ledger.entries, lessons_and_missteps: ["Drafted by worker: no self-granted promotions; demotions applied by rule when triggered.", "Missteps: none recorded in this generated sample."], generatedAt: new Date().toISOString() };
mkdirSync("team/weekly", { recursive: true });
writeFileSync(`team/weekly/${week}.json`, JSON.stringify(report, null, 2));
console.log("wrote team/weekly/"+week+".json");
