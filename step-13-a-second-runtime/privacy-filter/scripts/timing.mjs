import { env, pipeline } from "@huggingface/transformers";

/** Times the filter on short owner-style messages (model load excluded). */

env.cacheDir = process.env.PRIVACY_FILTER_CACHE_DIR ?? "./models";
const tLoad = performance.now();
const run = await pipeline("token-classification", "openai/privacy-filter", { dtype: "q4" });
const loadMs = Math.round(performance.now() - tLoad);
const rssMiB = Math.round(process.memoryUsage().rss / (1024 * 1024));
const texts = [
  "Ayesha Khan ko 45000 salary di hai, account 0123-4567-8901",
  "Bilal Ahmed se 12000 udhaar liya, 0333 7654321 par milta hai",
  "Chacha Fabrics ko payment 8000",
  "customer Sana Malik ka email sana.malik@example.com hai",
  "Hina Raza ki CNIC 42101-1234567-8 hai",
  "Naya customer Usman Tariq, contact 0321-9876543",
  "Password change kar diya: sunset123",
  "October close ka review kal karna hai",
  "Gulberg Hardware ne bill 1350 bheja, phone 0300-1112233",
  "Stock count: 12 bolts at 3,000 each",
];
await run(texts[0], { aggregation_strategy: "simple" });
let totalMs = 0;
for (const t of texts) {
  const t0 = performance.now();
  await run(t, { aggregation_strategy: "simple" });
  totalMs += performance.now() - t0;
}
const perText = totalMs / texts.length;
console.log(JSON.stringify({ texts: texts.length, loadMs, rssMiB, totalMs: Math.round(totalMs), msPerText: Math.round(perText) }));
