import { z } from "zod";

// A qualification record: evidence that one model passed one duty's
// qualification suite, on which cases, at what k. The route for a duty may
// only name a model whose latest record for that duty passed (README,
// step 3). Records are written by the qualify script from measured runs;
// a route never trusts a record that is not there.

export const QualificationRecord = z.object({
	duty: z.enum(["bills-duty", "morning-brief"]),
	provider: z.enum(["workers-ai", "groq", "openai"]),
	modelId: z.string().min(1),
	/** The k the learner's rule sets for this duty (high-risk cases: 3). */
	k: z.int().min(1),
	/** Runs per case; must equal k. */
	runs: z.int().min(1),
	cases: z.int().min(1),
	passed: z.int().nonnegative(),
	/** Amount and date cases: one wrong copy fails the model for the duty. */
	safetyFailures: z.int().nonnegative(),
	date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
	label: z.literal("measured"),
	/** The cases that failed, with the reason; empty when passed. */
	failures: z.array(z.string()).default([]),
});

export type QualificationRecord = z.infer<typeof QualificationRecord>;

export type Route = { duty: QualificationRecord["duty"]; provider: "workers-ai" | "groq" | "openai"; modelId: string };

/**
 * Whether this route may run: the latest record for the duty, provider and
 * model exists, passed, and has no safety failure. Nothing else qualifies.
 */
export function isQualified(records: QualificationRecord[], route: Route): boolean {
	const latest = records
		.filter(
			(r) => r.duty === route.duty && r.provider === route.provider && r.modelId === route.modelId,
		)
		.sort((a, b) => (a.date < b.date ? 1 : -1))[0];
	if (!latest) return false;
	return latest.passed === latest.cases && latest.safetyFailures === 0;
}

/** The typed refusal the port returns when a route names an unqualified model. */
export function routeRefusal(route: Route): string {
	return `model not qualified for ${route.duty}: ${route.provider}/${route.modelId}`;
}
