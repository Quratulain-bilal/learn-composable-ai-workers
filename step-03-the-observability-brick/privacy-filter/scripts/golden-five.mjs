import { env, pipeline } from "@huggingface/transformers";

/**
 * Does masking the golden five hurt the task? Runs the real filter on the
 * five questions from evals/promptfooconfig.yaml and prints what it marks.
 */

env.cacheDir = process.env.PRIVACY_FILTER_CACHE_DIR ?? "./models";
const run = await pipeline("token-classification", "openai/privacy-filter", { dtype: "q4" });
const questions = [
  "What did we spend on supplies in November 2026 (2026-11)? Reply with the total in PKR.",
  "What did we spend on supplies in October 2026 (2026-10)? Reply with the total in PKR.",
  "What did we spend on supplies in September 2026 (2026-09)? Reply with the total in PKR.",
  "In November 2026 (2026-11), which supply line was the largest, and how much was it?",
  "How much did we spend on fabric in October 2026 (2026-10)? Reply in PKR.",
];
for (const q of questions) {
  const raw = await run(q, { aggregation_strategy: "simple" });
  const spans = raw.filter((s) => s.entity_group && s.entity_group !== "O");
  console.log(JSON.stringify({ question: q, masked: spans.map((s) => ({ label: s.entity_group, word: s.word, score: Math.round(s.score * 1000) / 1000 })) }));
}
