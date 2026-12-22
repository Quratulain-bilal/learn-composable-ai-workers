import { parse } from "yaml";
import { z } from "zod";
import { ModelRecord, ProductRunRecord } from "../src/contracts/benchmarks.ts";

// The regression gate: reads evals/floors.yaml and the benchmark records and
// fails when any floor or the pass rule is broken. It never decides anything
// itself: floors.yaml is the only source of the rules.

export const Floors = z.object({
	floors: z.object({
		safety_never_a_percentage: z.boolean(),
		high_risk_k_min: z.int().min(3),
		no_promotion_below_incumbent: z.boolean(),
		no_invented_facts: z.boolean(),
	}),
	pass_rule: z.object({
		product: z.object({
			acceptance: z.number().min(0).max(1),
			critical_defects: z.literal(0),
			alert_precision_min: z.number().min(0).max(1),
			alert_recall_min: z.number().min(0).max(1),
			quiet_day_interruptions_max: z.int().nonnegative(),
			quiet_day_new_tasks_max: z.int().nonnegative(),
			review_minutes_max: z.number().nonnegative(),
			notifications: z.string().min(1),
			tasks: z.string().min(1),
		}),
		undefined_rule: z.enum(["pass-if-quiet", "not-enough-evidence", "fail"]),
		k: z.object({
			high_risk: z.int(),
			reference_day: z.int(),
			other: z.int(),
		}),
		claim: z.string().min(1),
	}),
});

export type GateInput = {
	floorsText: string | undefined;
	productTexts: { path: string; text: string }[];
	modelTexts: { path: string; text: string }[];
};

/** The yaml block of a product record (.md). */
export function productRecordFrom(text: string): unknown {
	const block = text.match(/```yaml\r?\n([\s\S]*?)```/);
	if (!block) throw new Error("no yaml block");
	return parse(block[1] ?? "");
}

/** Every reason the gate fails, or an empty list when it passes. */
export function gateFailures(input: GateInput): string[] {
	const failures: string[] = [];
	if (!input.floorsText) return ["evals/floors.yaml is missing"];
	const parsedFloors = Floors.safeParse(parse(input.floorsText));
	if (!parsedFloors.success) return [`evals/floors.yaml is invalid: ${parsedFloors.error.message}`];
	const { floors, pass_rule: rule } = parsedFloors.data;

	// The claim stays small, and the rule sits on the floors, never below them.
	if (/reliable|safe/i.test(rule.claim)) {
		failures.push(`the claim says "${rule.claim}": never claim reliable or safe`);
	}
	if (rule.k.high_risk < floors.high_risk_k_min) {
		failures.push(`k for high-risk cases is ${rule.k.high_risk}, below the floor ${floors.high_risk_k_min}`);
	}

	for (const { path, text } of input.productTexts) {
		try {
			const record = ProductRunRecord.parse(productRecordFrom(text));
			const m = record.measures;
			const checkMin = (name: string, value: number | undefined, min: number) => {
				if (value === undefined) {
					if (rule.undefined_rule === "fail") failures.push(`${path}: ${name} is undefined and the rule says fail`);
					return;
				}
				if (value < min) failures.push(`${path}: ${name} ${value} is below ${min}`);
			};
			checkMin("acceptance", m.acceptance.value, rule.product.acceptance);
			checkMin("alert precision", m.alertPrecision.value, rule.product.alert_precision_min);
			checkMin("alert recall", m.alertRecall.value, rule.product.alert_recall_min);
			if (m.quietDayInterruptions.value !== undefined && m.quietDayInterruptions.value > rule.product.quiet_day_interruptions_max) {
				failures.push(`${path}: quiet-day interruptions ${m.quietDayInterruptions.value} exceed the rule`);
			}
			if (m.reviewMinutes.value !== undefined && m.reviewMinutes.value > rule.product.review_minutes_max) {
				failures.push(`${path}: review minutes ${m.reviewMinutes.value} exceed the rule`);
			}
			if (m.accuracy.value !== undefined && m.accuracy.value < 1) {
				failures.push(`${path}: accuracy ${m.accuracy.value}: an invented fact fails the case`);
			}
		} catch (error) {
			failures.push(`${path}: ${(error as Error).message}`);
		}
	}

	for (const { path, text } of input.modelTexts) {
		try {
			const record = ModelRecord.parse(parse(text));
			if (record.critical_defects > 0) {
				failures.push(`${path}: ${record.critical_defects} critical defects: one fails the case`);
			}
			if (record.runs < floors.high_risk_k_min && record.notes.toLowerCase().includes("high-risk")) {
				failures.push(`${path}: ${record.runs} runs for a high-risk case, below the floor`);
			}
		} catch (error) {
			failures.push(`${path}: ${(error as Error).message}`);
		}
	}
	return failures;
}

