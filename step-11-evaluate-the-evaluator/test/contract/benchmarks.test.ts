import { describe, expect, it } from "vitest";
import { ModelRecord, ProductRunRecord } from "../../src/contracts/benchmarks";

const product = {
	scenario: "reference-day",
	scenarioVersion: "reference-day@v1",
	keyVersion: "step-01-key",
	system: "ambient-step-01-worker",
	systemVersion: "0.0.0",
	expectedResult: "two notifications on one task, one task",
	authority: ["read-only sources"],
	date: "2026-12-15",
	connectors: ["sandbox sources"],
	rawOutput: "benchmarks/product/raw/run-1.md",
	measures: {
		acceptance: { value: 1, label: "measured" },
		accuracy: { value: 1, label: "measured" },
		alertPrecision: { value: 1, label: "measured" },
		alertRecall: { value: 1, label: "measured" },
		quietDayInterruptions: { value: 0, label: "measured" },
		reviewMinutes: { value: 4, label: "measured" },
		costPerAcceptedTask: { label: "unavailable", note: "faux provider, no cost" },
	},
};

const model = {
	duty: "watch-commitments",
	scenario: "reference-day@v1",
	provider: "workers-ai",
	model_id: "@cf/zai-org/glm-4.7-flash",
	version: "2026-12-01",
	date: "2026-12-15",
	route: "single",
	runs: 3,
	tokens: { input: 1000, output: 200, cached_input: 0 },
	retries: 0,
	latency_ms: { median: 800, p95: 1500 },
	reviewer_minutes: 4,
	accepted: 2,
	critical_defects: 0,
	variable_cost_usd: 0.01,
	cost_per_accepted_task_usd: 0.005,
	label: "measured",
	notes: "",
};

describe("the benchmark record contracts", () => {
	it("parses a complete product record", () => {
		expect(ProductRunRecord.parse(product).system).toBe("ambient-step-01-worker");
	});

	it("fails a record without an evidence label", () => {
		const broken = {
			...product,
			measures: { ...product.measures, alertRecall: { value: 1 } },
		};
		expect(() => ProductRunRecord.parse(broken)).toThrow();
	});

	it("fails a measured result with no raw output link", () => {
		const { rawOutput: _, ...withoutRaw } = product;
		expect(() => ProductRunRecord.parse(withoutRaw)).toThrow(/raw output/i);
	});

	it("parses a complete model record", () => {
		expect(ModelRecord.parse(model).accepted).toBe(2);
	});

	it("leaves cost per accepted task undefined when nothing was accepted", () => {
		expect(() =>
			ModelRecord.parse({ ...model, accepted: 0, cost_per_accepted_task_usd: 0.01 }),
		).toThrow(/undefined/i);
	});

	it("demands cost per accepted task when something was accepted", () => {
		const { cost_per_accepted_task_usd: _, ...withoutRatio } = model;
		expect(() => ModelRecord.parse(withoutRatio)).toThrow(/must be given/i);
	});
});
