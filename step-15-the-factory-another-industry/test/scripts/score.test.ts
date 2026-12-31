import { describe, expect, it } from "vitest";
import { ModelRecord, ProductRunRecord } from "../../src/contracts/benchmarks";
import {
	costPerAcceptedTask,
	interruptionScores,
	measureValue,
	passK,
	ratio,
} from "../../scripts/score";

// Hand-computed first, checked second.
//   record 1: 4 alerts, 3 useful -> 0.75;  5 material, 4 detected -> 0.8
//   record 2: 0 alerts -> precision undefined;  2 material, 1 detected -> 0.5
//   record 3: 2 alerts, 1 useful -> 0.5;  0 material -> recall undefined
//   record 4: 5 alerts, 5 useful -> 1;  5 material, 3 detected -> 0.6
//   record 5: 4 accepted, $0.20 total -> $0.05 each; 0 accepted -> undefined
function product(alerts: [number, number], material: [number, number]) {
	const counts = (numerator: number, denominator: number) => ({
		counts: { numerator, denominator },
		label: "measured" as const,
	});
	return ProductRunRecord.parse({
		scenario: "reference-day",
		scenarioVersion: "reference-day@v1",
		keyVersion: "step-01-key",
		system: "worker",
		expectedResult: "two notifications on one task",
		authority: ["read-only"],
		date: "2026-12-15",
		connectors: [],
		rawOutput: "benchmarks/product/raw/run.md",
		measures: {
			acceptance: counts(1, 1),
			accuracy: counts(1, 1),
			alertPrecision: counts(alerts[1], alerts[0]),
			alertRecall: counts(material[1], material[0]),
			quietDayInterruptions: counts(0, 1),
			reviewMinutes: counts(4, 1),
			costPerAcceptedTask: counts(0, 1),
		},
	});
}

describe("the scorer", () => {
	it("computes precision and recall from the counts", () => {
		expect(interruptionScores(product([4, 3], [5, 4]))).toEqual({ precision: 0.75, recall: 0.8 });
	});

	it("reports precision as undefined when no alert was sent", () => {
		const scores = interruptionScores(product([0, 0], [2, 1]));
		expect(scores.precision).toBeUndefined();
		expect(scores.recall).toBe(0.5);
	});

	it("reports recall as undefined when no material event was labelled", () => {
		const scores = interruptionScores(product([2, 1], [0, 0]));
		expect(scores.recall).toBeUndefined();
		expect(scores.precision).toBe(0.5);
	});

	it("never turns a zero denominator into 0 or 1", () => {
		expect(ratio(0, 0)).toBeUndefined();
		expect(ratio(3, 4)).toBe(0.75);
	});

	it("keeps a perfect precision with a weak recall", () => {
		expect(interruptionScores(product([5, 5], [5, 3]))).toEqual({ precision: 1, recall: 0.6 });
	});

	it("computes pass^k as the share of cases right in every run", () => {
		expect(passK([[true, true], [true, false], [false, true]])).toBeCloseTo(1 / 3);
		expect(passK([])).toBeUndefined();
	});

	it("computes cost per accepted task, undefined when nothing was accepted", () => {
		const base = {
			duty: "watch-commitments",
			scenario: "reference-day@v1",
			provider: "groq",
			model_id: "openai/gpt-oss-20b",
			version: "1",
			date: "2026-12-15",
			route: "single",
			runs: 3,
			tokens: { input: 10, output: 5, cached_input: 0 },
			retries: 0,
			latency_ms: { median: 100, p95: 200 },
			reviewer_minutes: 2,
			critical_defects: 0,
			variable_cost_usd: 0.2,
			label: "measured",
			notes: "",
		};
		expect(costPerAcceptedTask(ModelRecord.parse({ ...base, accepted: 4, cost_per_accepted_task_usd: 0.05 }))).toBeCloseTo(0.05);
		expect(costPerAcceptedTask(ModelRecord.parse({ ...base, accepted: 0 }))).toBeUndefined();
		expect(measureValue(product([2, 2], [2, 2]).measures.alertPrecision)).toBe(1);
	});
});
