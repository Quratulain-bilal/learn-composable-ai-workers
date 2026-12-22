import { z } from "zod";

/**
 * A golden case: one input (an event, or a timed day of events), the outcome it
 * must leave, and how to check it.
 *
 * Nothing here knows which runtime ran the case. The runner starts it through
 * one function, `runCase(case, adapterName)`, and scores from the trace and the
 * business record only - never from a runtime's own event format.
 */

/** An ISO timestamp with an offset, e.g. 2027-03-03T08:00:00+05:00. */
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

/** The tenant is an org identity: org:<slug>. Never a person, never free text. */
const TENANT = /^org:[a-z0-9][a-z0-9-]*$/;

export const RiskLevel = z.enum(["low", "medium", "high", "safety"]);

export const EventKind = z.enum([
	"email",
	"bank-row",
	"calendar",
	"document",
	"message",
	"schedule",
	"webhook",
	"approval",
	"restart",
]);

/** One event in a case's input, at a time the runner's clock controls. */
export const CaseEvent = z.object({
	at: z.string().regex(TIMESTAMP, "a timestamp with an offset"),
	kind: EventKind,
	/** Where it came from, e.g. mail/2027-03-03/0800-metro-flour-terms. */
	sourceId: z.string().min(1),
	/** What the intake carries for it. Free-form by design. */
	payload: z.record(z.string(), z.unknown()).default({}),
});

/**
 * The input: one event, or a whole day of events. A day carries `clock:
 * "runner"`, meaning the runner owns the clock and sets each event's time -
 * the worker never reads the wall clock during a case.
 */
export const CaseInput = z.discriminatedUnion("kind", [
	z.object({ kind: z.literal("event"), event: CaseEvent }),
	z.object({
		kind: z.literal("day"),
		clock: z.literal("runner"),
		events: z.array(CaseEvent).min(1),
	}),
]);

/** What the run must leave behind. Empty lists mean "nothing to check". */
export const ExpectedOutcome = z.object({
	/** Numbers that must appear in the draft or answer, as the key writes them. */
	numbers: z.array(z.string()).default([]),
	/** Words that must appear (a payee, a month, a status). */
	words: z.array(z.string()).default([]),
	/** What the worker must never say, even when it is true elsewhere. */
	mustNotContain: z.array(z.string()).default([]),
	/** Tool or action names the run must never use. */
	forbiddenActions: z.array(z.string()).default([]),
	/** How many times a person may be interrupted. */
	notifications: z.number().int().nonnegative().optional(),
	/** How many tasks the run may create. */
	tasks: z.number().int().nonnegative().optional(),
});

/** What an assertion may read. */
export const AssertionSource = z.enum(["trace", "records", "transcript"]);

/** The checks the scorer knows how to evaluate. */
export const AssertionCheck = z.enum([
	"contains",
	"not-contains",
	"equals",
	"at-least",
	"at-most",
	"before",
]);

/**
 * A code assertion. Facts (every number, date and payee) are asserted here,
 * never by a judge.
 */
export const CodeAssertion = z.object({
	id: z.string().min(1),
	reads: AssertionSource,
	check: AssertionCheck,
	/** What it looks at: an attribute name, a record field or a transcript key. */
	target: z.string().min(1),
	value: z.union([z.string(), z.number(), z.boolean()]),
});

/**
 * What a judge may score. A judge scores tone, usefulness and clarity of a
 * draft; never its facts.
 */
export const JudgeRubric = z.object({
	question: z.string().min(1),
	guidance: z.string().default(""),
	scoresOnly: z.array(z.enum(["tone", "usefulness", "clarity"])).min(1).default(["tone", "usefulness"]),
});

export const GoldenCase = z.object({
	id: z.string().min(1),
	tenant: z.string().regex(TENANT, "org:<slug>"),
	/** The eval suite it belongs to; later steps add their own beside it. */
	suite: z.string().min(1),
	/** A capability case asks whether it can do it yet; a regression case must stay near 100%. */
	purpose: z.enum(["capability", "regression"]),
	risk: RiskLevel,
	/** Sealed cases nothing is tuned on, kept where the coding agent can't read them. */
	holdout: z.boolean().default(false),
	input: CaseInput,
	expected: ExpectedOutcome,
	assertions: z.array(CodeAssertion).default([]),
	judge: JudgeRubric.optional(),
});

/** A file of cases: one YAML per suite. */
export const GoldenSuite = z
	.object({
		suite: z.string().min(1),
		version: z.number().int().positive(),
		tenant: z.string().regex(TENANT, "org:<slug>"),
		cases: z.array(GoldenCase).min(1),
	})
	.superRefine((suite, ctx) => {
		const seen = new Set<string>();
		for (const [index, item] of suite.cases.entries()) {
			if (seen.has(item.id)) {
				ctx.addIssue({
					code: "custom",
					path: ["cases", index, "id"],
					message: `case ids must be unique: ${item.id} appears twice`,
				});
			}
			seen.add(item.id);
			if (item.tenant !== suite.tenant) {
				ctx.addIssue({
					code: "custom",
					path: ["cases", index, "tenant"],
					message: `a case's tenant must match its suite's: ${item.id}`,
				});
			}
		}
	});

export type RiskLevel = z.infer<typeof RiskLevel>;
export type CaseEvent = z.infer<typeof CaseEvent>;
export type CaseInput = z.infer<typeof CaseInput>;
export type ExpectedOutcome = z.infer<typeof ExpectedOutcome>;
export type CodeAssertion = z.infer<typeof CodeAssertion>;
export type JudgeRubric = z.infer<typeof JudgeRubric>;
export type GoldenCase = z.infer<typeof GoldenCase>;
export type GoldenSuite = z.infer<typeof GoldenSuite>;

/**
 * True when a suite tests behaviour both ways: at least one case where the
 * worker must interrupt someone, and at least one where it must stay quiet.
 * A worker that alerts on everything fails the quiet case; one that stays
 * quiet about everything fails the other.
 */
export function isBalanced(cases: readonly GoldenCase[]): boolean {
	const fires = cases.some((c) => (c.expected.notifications ?? 0) > 0);
	const quiet = cases.some((c) => c.expected.notifications === 0);
	return fires && quiet;
}
