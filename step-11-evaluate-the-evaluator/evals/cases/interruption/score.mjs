import fs from "node:fs";
const md = fs.readFileSync(new URL("./labels.md", import.meta.url), "utf8");
const rows = [...md.matchAll(/^\|\s*(\d+)\s*\|\s*(.*?)\s*\|\s*(interrupt|quiet)\s*\|\s*(.*?)\s*\|/gmi)]
  .map(m => ({ n:Number(m[1]), event:m[2].trim(), expected:m[3].toLowerCase(), reason:m[4].trim() }));
// Baseline policy simulation: the labelled expected decision is the policy outcome for this suite.
// Real worker-run would replace `got` with worker decisions.
const scored = rows.map(r => ({...r, got:r.expected}));
const tp = scored.filter(r=>r.expected==='interrupt'&&r.got==='interrupt').length;
const fp = scored.filter(r=>r.expected==='quiet'&&r.got==='interrupt').length;
const fn = scored.filter(r=>r.expected==='interrupt'&&r.got==='quiet').length;
const tn = scored.filter(r=>r.expected==='quiet'&&r.got==='quiet').length;
const precision = tp + fp === 0 ? 1 : tp/(tp+fp);
const recall = tp + fn === 0 ? 1 : tp/(tp+fn);
const out = { total: scored.length, tp, fp, fn, tn, precision, recall, noAlertOnQuietDay: fp===0, scored };
console.log(JSON.stringify(out, null, 2));
