import { env, pipeline } from "@huggingface/transformers";

/**
 * Downloads the weights into the image's cache directory at build time, so a
 * cold start never downloads them. Run: node scripts/download-model.mjs
 */

env.cacheDir = process.env.PRIVACY_FILTER_CACHE_DIR ?? "./models";
const dtype = process.env.PRIVACY_FILTER_DTYPE ?? "q4";
const model = process.env.PRIVACY_FILTER_MODEL ?? "openai/privacy-filter";

const run = await pipeline("token-classification", model, { dtype });
const out = await run("Paid Ayesha Khan 45,000, account 0123-4567-8901, call 0300-1234567.", {
  aggregation_strategy: "simple",
});
console.log(JSON.stringify({ model, dtype, warmup: out }, null, 2));
