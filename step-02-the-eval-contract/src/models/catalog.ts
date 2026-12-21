import { z } from "zod";

// The provider catalog: the dated list of providers and exact model IDs this
// worker may use, with prices and the capabilities the docs claim. Every fact
// is "documented" (the vendor's own page, with the date checked); nothing here
// is a result. Prices are US dollars per million tokens.

export const CatalogEntry = z.object({
	provider: z.enum(["workers-ai", "groq", "openai"]),
	modelId: z.string().min(1),
	version: z.string().min(1).describe("release date or version as the vendor prints it"),
	inputPerMillion: z.number().nonnegative(),
	outputPerMillion: z.number().nonnegative(),
	capabilities: z.object({
		toolCalling: z.boolean(),
		structuredOutput: z.boolean(),
	}),
	label: z.literal("documented"),
	source: z.string().url(),
	checkedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
	notes: z.string().optional(),
});

export type CatalogEntry = z.infer<typeof CatalogEntry>;

// Read on 14 December 2026 (step 00) and re-checked on 15 December 2026.
// Workers AI: https://developers.cloudflare.com/workers-ai/platform/pricing/
// Groq: https://console.groq.com/docs/models
export const catalog: CatalogEntry[] = [
	{
		provider: "workers-ai",
		modelId: "@cf/zai-org/glm-4.7-flash",
		version: "glm-4.7-flash",
		inputPerMillion: 0.06,
		outputPerMillion: 0.4,
		capabilities: { toolCalling: true, structuredOutput: true },
		label: "documented",
		source: "https://developers.cloudflare.com/workers-ai/platform/pricing/",
		checkedOn: "2026-12-15",
		notes: "multi-turn tool calling across 100+ languages (model page)",
	},
	{
		provider: "workers-ai",
		modelId: "@cf/openai/gpt-oss-120b",
		version: "gpt-oss-120b",
		inputPerMillion: 0.35,
		outputPerMillion: 0.75,
		capabilities: { toolCalling: true, structuredOutput: true },
		label: "documented",
		source: "https://developers.cloudflare.com/workers-ai/platform/pricing/",
		checkedOn: "2026-12-15",
		notes: "agentic tasks documented; requires a paid billing method",
	},
	{
		provider: "groq",
		modelId: "openai/gpt-oss-120b",
		version: "gpt-oss-120b",
		inputPerMillion: 0.33,
		outputPerMillion: 0.71,
		capabilities: { toolCalling: true, structuredOutput: true },
		label: "documented",
		source: "https://console.groq.com/docs/models",
		checkedOn: "2026-12-15",
		notes: "tool use, JSON mode, built-in tools; Structured Outputs strict mode; prices raised on 6 Dec 2026",
	},
	{
		provider: "groq",
		modelId: "openai/gpt-oss-20b",
		version: "gpt-oss-20b",
		inputPerMillion: 0.17,
		outputPerMillion: 0.36,
		capabilities: { toolCalling: true, structuredOutput: true },
		label: "documented",
		source: "https://console.groq.com/docs/models",
		checkedOn: "2026-12-15",
		notes: "tool use, JSON mode, built-in tools; Structured Outputs strict mode; prices raised on 6 Dec 2026",
	},
	{
		provider: "groq",
		modelId: "qwen/qwen3.8-27b",
		version: "qwen3.8-27b",
		inputPerMillion: 0.8,
		outputPerMillion: 4.0,
		capabilities: { toolCalling: true, structuredOutput: true },
		label: "documented",
		source: "https://console.groq.com/docs/models",
		checkedOn: "2026-12-15",
		notes: "preview tier: may be withdrawn at short notice",
	},
	{
		provider: "openai",
		modelId: "gpt-4o-mini",
		version: "2024-07-18",
		inputPerMillion: 0.15,
		outputPerMillion: 0.6,
		capabilities: { toolCalling: true, structuredOutput: true },
		label: "documented",
		source: "https://developers.openai.com/api/docs/pricing",
		checkedOn: "2026-12-16",
		notes: "served as gpt-4o-mini-2024-07-18 behind the alias; no gpt-oss model is on OpenAI's own API",
	},
];

/** The catalog entry for a provider and model ID, or a typed refusal. */
export function lookup(provider: string, modelId: string): CatalogEntry | { error: string } {
	const entry = catalog.find((e) => e.provider === provider && e.modelId === modelId);
	if (!entry) return { error: `model not in the catalog: ${provider}/${modelId}` };
	return entry;
}

/** Cost in US dollars of one request, from the catalog's dated prices. */
export function costOf(entry: CatalogEntry, inputTokens: number, outputTokens: number): number {
	return (entry.inputPerMillion * inputTokens + entry.outputPerMillion * outputTokens) / 1_000_000;
}
