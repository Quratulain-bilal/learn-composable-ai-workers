import { env, pipeline } from "@huggingface/transformers";
import { z } from "zod";

/**
 * The filter itself: OpenAI Privacy Filter through Transformers.js.
 *
 * It is a token-classification model that marks spans of text with eight
 * labels (private_person, private_address, private_email, private_phone,
 * private_url, private_date, account_number, secret). It is a measured
 * layer, not anonymization: it misses spans, it is mainly English, and the
 * academy's rule is that its misses are measured, never assumed away.
 */

const MODEL_ID = process.env.PRIVACY_FILTER_MODEL ?? "openai/privacy-filter";
const DTYPE = process.env.PRIVACY_FILTER_DTYPE ?? "q4";

env.cacheDir = process.env.PRIVACY_FILTER_CACHE_DIR ?? "./models";

export const SpanSchema = z.object({
  label: z.string().min(1),
  start: z.number().int().nonnegative(),
  end: z.number().int().nonnegative(),
  score: z.number().min(0).max(1),
  text: z.string(),
});
export type Span = z.infer<typeof SpanSchema>;

export const DetectRequestSchema = z.object({
  text: z.string(),
  threshold: z.number().min(0).max(1).optional(),
});
export type DetectRequest = z.infer<typeof DetectRequestSchema>;

export const DetectResponseSchema = z.object({
  model: z.string(),
  spans: z.array(SpanSchema),
});
export type DetectResponse = z.infer<typeof DetectResponseSchema>;

type TokenClassifier = (
  text: string,
  options: { aggregation_strategy: "simple" },
) => Promise<
  Array<{ entity_group?: string; entity?: string; score?: number; start: number; end: number }>
>;

let classifier: Promise<TokenClassifier> | null = null;

function getClassifier(): Promise<TokenClassifier> {
  if (!classifier) {
    classifier = pipeline("token-classification", MODEL_ID, {
      dtype: DTYPE as "q4",
    }) as unknown as Promise<TokenClassifier>;
  }
  return classifier;
}

/** Warm the model (called once at startup so the first request is not the download). */
export async function warm(): Promise<void> {
  await getClassifier();
}

/**
 * Find personal-data spans in text, in order, keeping only spans whose score
 * is at or above the threshold. Throws if the model cannot answer: callers
 * fail closed.
 */
export async function detectText(text: string, threshold = 0.5): Promise<Span[]> {
  const run = await getClassifier();
  const raw = await run(text, { aggregation_strategy: "simple" });
  const spans: Span[] = [];
  let cursor = 0;
  for (const item of raw) {
    const label = item.entity_group ?? item.entity;
    const score = item.score ?? 0;
    if (!label || label === "O" || score < threshold) continue;
    const word = (item as { word?: string }).word ?? "";
    const at = text.indexOf(word, cursor);
    if (!word || at < 0) continue;
    const start = at;
    const end = at + word.length;
    cursor = end;
    spans.push({ label, start, end, score, text: text.slice(start, end) });
  }
  spans.sort((a, b) => a.start - b.start || b.end - a.end);
  return spans;
}
