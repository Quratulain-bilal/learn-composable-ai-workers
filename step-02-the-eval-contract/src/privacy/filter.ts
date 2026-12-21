import { z } from "zod";
import type { PiiSpan } from "./index.ts";

/**
 * The model-backed filter, as a port. The service (`privacy-filter/`) answers
 * one request shape over HTTP; tests inject a fake with the same shape, so the
 * suite never needs the model's weights.
 */

export interface FilterPort {
  detect(text: string): Promise<PiiSpan[]>;
}

const DetectResponseSchema = z.object({
  model: z.string(),
  spans: z.array(
    z.object({
      label: z.string().min(1),
      start: z.number().int().nonnegative(),
      end: z.number().int().nonnegative(),
      score: z.number().min(0).max(1),
      text: z.string(),
    }),
  ),
});

/**
 * Call the filter service beside the Worker. Throws on any failure - a bad
 * status, a bad shape, or a timeout - so callers fail closed, never open.
 */
export function httpFilter(baseUrl: string, timeoutMs = 10_000): FilterPort {
  const url = `${baseUrl.replace(/\/+$/, "")}/detect`;
  return {
    async detect(text: string): Promise<PiiSpan[]> {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) throw new Error(`privacy filter answered ${res.status}`);
      const parsed = DetectResponseSchema.safeParse(await res.json());
      if (!parsed.success) throw new Error("privacy filter returned a bad shape");
      return parsed.data.spans.map((s) => ({
        label: s.label as PiiSpan["label"],
        start: s.start,
        end: s.end,
        value: s.text,
      }));
    },
  };
}
