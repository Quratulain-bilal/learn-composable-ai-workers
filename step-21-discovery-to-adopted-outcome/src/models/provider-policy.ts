/**
 * Provider policy (step 15): the allowed list is checked before anything is
 * built. A prohibited provider never gets an adapter constructed, so there is
 * no request, no gateway call and no network - and the counters prove the
 * refusal happened before the build, not merely before a log line.
 */
import { z } from "zod";

export const ProviderPolicy = z.strictObject({
  orgId: z.string().startsWith("org:"),
  /** The customer's allowed providers, in preference order. */
  allowed: z.array(z.string().min(1)),
  /** Explicitly prohibited - checked first, so "prohibited" always wins. */
  prohibited: z.array(z.string()).default([]),
  /** Key references by name (the value is in the vault, never here). */
  keyRefs: z.record(z.string(), z.string()),
});
export type ProviderPolicy = z.infer<typeof ProviderPolicy>;

export interface PortCounters {
  readonly refused_before_build: Record<string, number>;
  readonly requests_built: Record<string, number>;
}

export function newCounters(): PortCounters {
  return { refused_before_build: {}, requests_built: {} };
}

export function bump(counters: PortCounters, kind: keyof PortCounters, provider: string): void {
  const bucket = counters[kind];
  bucket[provider] = (bucket[provider] ?? 0) + 1;
}

export type BuildDecision =
  | { readonly ok: true; readonly provider: string; readonly adapterBuilt: true }
  | { readonly ok: false; readonly reason: "provider_prohibited" | "provider_not_allowed"; readonly provider: string };

/**
 * The one gate before the adapter's constructor. Prohibited beats allowed:
 * a provider on both lists is refused.
 */
export function decideProvider(input: {
  policy: ProviderPolicy;
  provider: string;
  counters: PortCounters;
  /** Called only when the provider passes; a test passes one that throws. */
  buildAdapter: (provider: string) => void;
}): BuildDecision {
  const { policy, provider, counters } = input;
  if (policy.prohibited.includes(provider)) {
    bump(counters, "refused_before_build", provider);
    return { ok: false, reason: "provider_prohibited", provider };
  }
  if (!policy.allowed.includes(provider)) {
    bump(counters, "refused_before_build", provider);
    return { ok: false, reason: "provider_not_allowed", provider };
  }
  bump(counters, "requests_built", provider);
  input.buildAdapter(provider);
  return { ok: true, provider, adapterBuilt: true };
}
