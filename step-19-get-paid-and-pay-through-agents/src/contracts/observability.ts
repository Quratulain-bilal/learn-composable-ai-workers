import { z } from "zod";

/**
 * The observability policy, on top of step 2's trace shape: which attributes may
 * carry content and which data classes are masked before export; the sampling
 * rule, with the runs that are always kept; retention per data class; who may
 * read a trace; and the SLOs, each with its threshold and the alert that fires
 * when it is broken.
 *
 * The policy is data, not code: the redactor, the sampler and the exporter read
 * it, so changing what leaves the worker is a reviewed change to one file.
 */

export const DataClass = z.enum(["content", "identifier", "safety", "approval"]);

export const MaskKind = z.enum(["none", "email", "secret", "amount", "person", "free-text"]);

/** One attribute, or a family by prefix (`bricks.*`). The exact name wins over a family. */
export const AttributeRule = z.object({
	name: z.string().min(1),
	dataClass: DataClass,
	mayCarryContent: z.boolean().default(false),
	mask: MaskKind.default("none"),
});

/** Why a run happened: what decides whether it is kept. */
export const RunWhy = z.enum(["ordinary", "error", "refusal", "safety", "eval", "consequential", "alert"]);

export const SamplingRule = z.object({
	/** The share of ordinary runs kept, 0 to 1. Always-keep runs ignore it. */
	ordinaryRate: z.number().min(0).max(1),
	/** Runs kept whatever the rate. Never empty: the list is the point of the rule. */
	alwaysKeep: z.array(RunWhy).min(1),
});

export const RetentionRule = z.object({
	dataClass: DataClass,
	days: z.number().int().positive(),
});

/** Who may read a trace, and whether every read is logged. */
export const ReaderRule = z.object({
	role: z.enum(["company-member", "operator", "support"]),
	scope: z.enum(["own-company", "named-companies"]),
	everyReadLogged: z.boolean(),
});

export const Slo = z.object({
	id: z.string().min(1),
	measure: z.enum(["latency-event-to-decision-p95-ms", "trace-completeness", "export-failure-rate"]),
	threshold: z.number().nonnegative(),
	unit: z.enum(["ms", "share"]),
	/** The alert that fires when the SLO is broken. */
	alert: z.string().min(1),
});

export const ObservabilityPolicy = z
	.object({
		version: z.number().int().positive(),
		attributes: z.array(AttributeRule).min(1),
		sampling: SamplingRule,
		retention: z.array(RetentionRule).min(3),
		readers: z.array(ReaderRule).min(1),
		slos: z.array(Slo).min(2),
	})
	.superRefine((policy, ctx) => {
		const seen = new Set<string>();
		for (const [index, rule] of policy.attributes.entries()) {
			if (seen.has(rule.name)) {
				ctx.addIssue({ code: "custom", path: ["attributes", index, "name"], message: `attribute rules must be unique: ${rule.name}` });
			}
			seen.add(rule.name);
		}
		const classes = new Set(policy.retention.map((r) => r.dataClass));
		for (const wanted of ["content", "identifier", "safety", "approval"] as const) {
			if (!classes.has(wanted)) {
				ctx.addIssue({ code: "custom", path: ["retention"], message: `retention needs a rule for every data class: ${wanted} is missing` });
			}
		}
		const sloIds = new Set<string>();
		for (const slo of policy.slos) {
			if (sloIds.has(slo.id)) ctx.addIssue({ code: "custom", path: ["slos"], message: `SLO ids must be unique: ${slo.id}` });
			sloIds.add(slo.id);
		}
	});

export type DataClass = z.infer<typeof DataClass>;
export type MaskKind = z.infer<typeof MaskKind>;
export type AttributeRule = z.infer<typeof AttributeRule>;
export type RunWhy = z.infer<typeof RunWhy>;
export type SamplingRule = z.infer<typeof SamplingRule>;
export type RetentionRule = z.infer<typeof RetentionRule>;
export type ReaderRule = z.infer<typeof ReaderRule>;
export type Slo = z.infer<typeof Slo>;
export type ObservabilityPolicy = z.infer<typeof ObservabilityPolicy>;

/** The rule for one attribute: the exact name first, then the longest family prefix. */
export function ruleFor(policy: ObservabilityPolicy, name: string): AttributeRule | undefined {
	const exact = policy.attributes.find((r) => r.name === name);
	if (exact) return exact;
	const families = policy.attributes
		.filter((r) => r.name.endsWith("*") && name.startsWith(r.name.slice(0, -1)))
		.sort((a, b) => b.name.length - a.name.length);
	return families[0];
}
