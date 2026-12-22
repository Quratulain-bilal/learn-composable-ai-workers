import { readFileSync, writeFileSync } from "node:fs";
import { env, pipeline } from "@huggingface/transformers";
import { detect as detectRules } from "../../src/privacy/index.ts";

/**
 * The privacy-filter evaluation (step 31).
 *
 * Runs openai/privacy-filter over the labelled synthetic corpus in
 * evals/privacy/texts.jsonl and scores precision and recall per label,
 * grouping every miss by kind and listing every false mark. It also scores
 * the fixed-format rules alone and the model and rules together, so the
 * operating point per flow can be chosen from numbers, not guesses.
 *
 * Run: node scripts/eval.mjs   (from privacy-filter/)
 */

env.cacheDir = process.env.PRIVACY_FILTER_CACHE_DIR ?? "./models";
const CORPUS = "../evals/privacy/texts.jsonl";
const OUT = "../evals/privacy/results.json";
const THRESHOLDS = [0.3, 0.5, 0.7];
const LABELS = [
  "private_person",
  "private_address",
  "private_email",
  "private_phone",
  "private_url",
  "private_date",
  "account_number",
  "secret",
];

const entries = readFileSync(CORPUS, "utf8")
  .trim()
  .split(/\r?\n/)
  .map((line) => JSON.parse(line));

const run = await pipeline("token-classification", "openai/privacy-filter", { dtype: "q4" });

function modelSpans(text) {
  const spans = [];
  let cursor = 0;
  for (const item of rawCache) {
    const label = item.entity_group ?? item.entity;
    const score = item.score ?? 0;
    if (!label || label === "O") continue;
    const word = item.word ?? "";
    const at = text.indexOf(word, cursor);
    if (!word || at < 0) continue;
    cursor = at + word.length;
    spans.push({ label, start: at, end: at + word.length, score });
  }
  return spans;
}

function goldSpans(entry) {
  const used = new Map();
  return entry.gold.map((g) => {
    const from = used.get(g.value) ?? 0;
    const start = entry.text.indexOf(g.value, from);
    if (start < 0) throw new Error(`gold value not found in text: ${entry.id} "${g.value}"`);
    used.set(g.value, start + 1);
    return { label: g.label, start, end: start + g.value.length, value: g.value };
  });
}

function bump(table, label, key) {
  const row = table.get(label) ?? { tp: 0, fp: 0, fn: 0 };
  row[key] += 1;
  table.set(label, row);
}

function score(entries, spansFor) {
  const per = new Map();
  const misses = [];
  const falseMarks = [];
  const labelMismatch = [];
  for (const entry of entries) {
    const gold = goldSpans(entry);
    const pred = spansFor(entry);
    const usedGold = new Set();
    for (const p of pred) {
      const gi = gold.findIndex((g, i) => !usedGold.has(i) && p.start < g.end && p.end > g.start);
      if (gi >= 0 && gold[gi].label === p.label) {
        usedGold.add(gi);
        bump(per, p.label, "tp");
      } else if (gi >= 0) {
        bump(per, p.label, "fp");
        bump(per, gold[gi].label, "fn");
        labelMismatch.push({ id: entry.id, predicted: p.label, gold: gold[gi].label, value: entry.text.slice(p.start, p.end) });
      } else {
        bump(per, p.label, "fp");
        falseMarks.push({ id: entry.id, label: p.label, value: entry.text.slice(p.start, p.end) });
      }
    }
    gold.forEach((g, i) => {
      if (!usedGold.has(i)) {
        bump(per, g.label, "fn");
        misses.push({ id: entry.id, label: g.label, value: g.value });
      }
    });
  }
  const labels = {};
  let tp = 0;
  let fp = 0;
  let fn = 0;
  for (const label of LABELS) {
    const row = per.get(label) ?? { tp: 0, fp: 0, fn: 0 };
    const precision = row.tp + row.fp === 0 ? null : row.tp / (row.tp + row.fp);
    const recall = row.tp + row.fn === 0 ? null : row.tp / (row.tp + row.fn);
    labels[label] = { ...row, precision, recall };
    tp += row.tp;
    fp += row.fp;
    fn += row.fn;
  }
  return {
    labels,
    overall: {
      tp,
      fp,
      fn,
      precision: tp + fp === 0 ? null : tp / (tp + fp),
      recall: tp + fn === 0 ? null : tp / (tp + fn),
    },
    misses,
    falseMarks,
    labelMismatch,
  };
}

// One inference per text; thresholds are applied afterwards.
const cache = new Map();
let rawCache = [];
for (const entry of entries) {
  rawCache = await run(entry.text, { aggregation_strategy: "simple" });
  cache.set(entry.id, modelSpans(entry.text));
}

const results = { model: "openai/privacy-filter", dtype: "q4", corpus: { texts: entries.length, goldSpans: entries.reduce((n, e) => n + e.gold.length, 0) }, thresholds: {} };

for (const threshold of THRESHOLDS) {
  const model = score(entries, (e) => cache.get(e.id).filter((s) => s.score >= threshold));
  const rulesOnly = score(entries, (e) => detectRules(e.text).map((s) => ({ label: s.label, start: s.start, end: s.end })));
  const both = score(entries, (e) => {
    const merged = [...cache.get(e.id).filter((s) => s.score >= threshold), ...detectRules(e.text).map((s) => ({ label: s.label, start: s.start, end: s.end }))];
    merged.sort((a, b) => a.start - b.start || b.end - a.end);
    const out = [];
    for (const span of merged) {
      const last = out[out.length - 1];
      if (last && span.start < last.end) continue;
      out.push(span);
    }
    return out;
  });
  results.thresholds[threshold] = { model, rulesOnly, both };
}

writeFileSync(OUT, JSON.stringify(results, null, 2));

for (const threshold of THRESHOLDS) {
  const r = results.thresholds[threshold];
  console.log(`\n=== threshold ${threshold} ===`);
  for (const [name, s] of Object.entries({ model: r.model, rules: r.rulesOnly, both: r.both })) {
    console.log(
      `${name.padEnd(6)} precision ${s.overall.precision === null ? "-" : s.overall.precision.toFixed(3)}  recall ${s.overall.recall === null ? "-" : s.overall.recall.toFixed(3)}  (tp ${s.overall.tp}, fp ${s.overall.fp}, fn ${s.overall.fn})`,
    );
  }
}
console.log(`\nwrote ${OUT}`);

const at05 = results.thresholds[0.5].model;
console.log("\nmisses at 0.5:");
for (const m of at05.misses) console.log(`  ${m.id} ${m.label}: ${m.value}`);
console.log("\nfalse marks at 0.5:");
for (const m of at05.falseMarks) console.log(`  ${m.id} ${m.label}: ${m.value}`);
console.log("\nlabel mismatches at 0.5:");
for (const m of at05.labelMismatch) console.log(`  ${m.id} predicted ${m.predicted} but gold ${m.gold}: ${m.value}`);
