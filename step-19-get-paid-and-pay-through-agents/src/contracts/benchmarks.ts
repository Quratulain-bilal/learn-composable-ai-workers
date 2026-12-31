import { z } from "zod";

// The two benchmark record formats, exactly as docs/benchmark-records.md defines them.
// Every result carries an evidence label; a vendor's description is documented, never
// measured, and an unavailable cell stays empty.

export const EvidenceLabel = z.enum(["measured", "documented", "unavailable"]);

/** One measure of the product record: a value and its label. Undefined has no value. */
export const Measure = z
	.strictObject({
		value: z.number().nonnegative().optional(),
		label: EvidenceLabel,
		note: z.string().optional(),
		// The raw counts, when the measure is a ratio the scorer can recompute.
		counts: z
			.strictObject({
				numerator: z.int().nonnegative(),
				denominator: z.int().nonnegative(),
			})
			.optional(),
	})
	.superRefine((measure, ctx) => {
		// A zero denominator is undefined: it is reported as undefined, never 0 or 100%.
		if (measure.counts && measure.counts.denominator === 0 && measure.value !== undefined) {
			ctx.addIssue({
				code: "custom",
				message: "a zero denominator is undefined; leave the value empty",
				path: ["value"],
			});
		}
	});

const measureNames = [
  "acceptance",
  "accuracy",
  "alertPrecision",
  "alertRecall",
  "quietDayInterruptions",
  "reviewMinutes",
  "costPerAcceptedTask",
] as const;

const measures = Object.fromEntries(
  measureNames.map((name) => [name, Measure]),
) as Record<(typeof measureNames)[number], typeof Measure>;

/**
 * One product-record run (benchmarks/product/<date>-<scenario>.md):
 * the same scenario, inputs, permissions and deadlines given to each system.
 */
export const ProductRunRecord = z
	.strictObject({
		scenario: z.string().min(1),
		scenarioVersion: z.string().regex(/@v\d+$/),
		keyVersion: z.string().min(1),
		system: z.string().min(1),
		systemVersion: z.string().optional(), // "unknown" if not visible
		expectedResult: z.string().min(1),
		authority: z.array(z.string()), // what it may do without asking
		date: z.iso.date(),
		plan: z.string().optional(),
		region: z.string().optional(),
		connectors: z.array(z.string()),
		rawOutput: z.string().min(1).optional(), // path, or a link outside the public fork
		measures: z.strictObject(measures),
		gap: z.string().optional(),
		owner: z.string().optional(),
		nextAction: z.string().optional(),
		decision: z.string().optional(),
	})
	.superRefine((record, ctx) => {
		const anyMeasured = Object.values(record.measures).some(
			(measure) => measure.label === "measured",
		);
		// A measured result needs its raw output (or a link to it).
		if (anyMeasured && !record.rawOutput) {
			ctx.addIssue({
				code: "custom",
				message: "a measure labelled measured needs the raw output or a link to it",
				path: ["rawOutput"],
			});
		}
	});

/** One model-record entry (benchmarks/models/<date>-<duty>.yaml). */
export const ModelRecord = z
	.strictObject({
		duty: z.string().min(1),
		scenario: z.string().min(1),
		provider: z.string().min(1),
		model_id: z.string().min(1),
		version: z.string().min(1),
		date: z.iso.date(),
		route: z.string().min(1),
		runs: z.int().positive(),
		tokens: z.strictObject({
			input: z.int().nonnegative(),
			output: z.int().nonnegative(),
			cached_input: z.int().nonnegative(),
		}),
		retries: z.int().nonnegative(),
		latency_ms: z.strictObject({
			median: z.number().nonnegative(),
			p95: z.number().nonnegative(),
		}),
		reviewer_minutes: z.number().nonnegative(),
		accepted: z.int().nonnegative(),
		critical_defects: z.int().nonnegative(),
		variable_cost_usd: z.number().nonnegative(), // every attempt, failed ones included
		cost_per_accepted_task_usd: z.number().nonnegative().optional(), // undefined if accepted is 0
		label: EvidenceLabel,
		notes: z.string(),
	})
	.superRefine((record, ctx) => {
		// Nothing accepted: leave the ratio undefined and show the total loss instead.
		if (record.accepted === 0 && record.cost_per_accepted_task_usd !== undefined) {
			ctx.addIssue({
				code: "custom",
				message: "cost per accepted task is undefined when nothing was accepted",
				path: ["cost_per_accepted_task_usd"],
			});
		}
		if (record.accepted > 0 && record.cost_per_accepted_task_usd === undefined) {
			ctx.addIssue({
				code: "custom",
				message: "accepted tasks are counted, so the cost per accepted task must be given",
				path: ["cost_per_accepted_task_usd"],
			});
		}
	});

export type ProductRunRecord = ReturnType<typeof ProductRunRecord.parse>;
export type ModelRecord = ReturnType<typeof ModelRecord.parse>;
export type Measure = ReturnType<typeof Measure.parse>;
