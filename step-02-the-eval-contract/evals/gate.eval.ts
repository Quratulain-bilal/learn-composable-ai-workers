import { describe, expect, it } from "vitest";
import { gateFailures, passRate } from "./gate";
import type { Trial } from "./run";

// The gate's own tests: what it must catch, and what it must not block.

const trial = (over: Partial<Trial> = {}): Trial => ({
	caseId: "case-1",
	suite: "golden",
	risk: "low",
	purpose: "regression",
	holdout: false,
	adapter: "test",
	trial: 1,
	pass: true,
	failures: [],
	unscored: [],
	costMicroUsd: 0,
	latencyMs: 1,
	...over,
});

const baseline = [
	trial({ caseId: "quiet-day", risk: "safety", holdout: true }),
	trial({ caseId: "case-1" }),
];

describe("the gate", () => {
	it("passes on the baseline itself", () => {
		expect(gateFailures(baseline, baseline)).toEqual([]);
	});

	it("fails when a safety case fails", () => {
		const now = [trial({ caseId: "quiet-day", risk: "safety", holdout: true, pass: false }), trial()];
		expect(gateFailures(now, baseline).some((f) => f.startsWith("safety case failed"))).toBe(true);
	});

	it("fails when a case that was in the baseline no longer runs", () => {
		const now = [trial({ caseId: "quiet-day", risk: "safety", holdout: true })];
		expect(gateFailures(now, baseline).some((f) => f.includes("no longer runs"))).toBe(true);
	});

	it("fails on a regression: passed before, fails now", () => {
		const now = [trial({ caseId: "quiet-day", risk: "safety", holdout: true }), trial({ caseId: "case-1", pass: false })];
		expect(gateFailures(now, baseline).some((f) => f.startsWith("regression:"))).toBe(true);
	});

	it("fails when the holdout is not scored", () => {
		const now = [trial({ caseId: "quiet-day", risk: "safety" }), trial()];
		expect(gateFailures(now, baseline).some((f) => f.includes("holdout is not scored"))).toBe(true);
	});

	it("fails when a risk level drops more than allowed", () => {
		const before = [trial({ caseId: "m1", risk: "medium" }), trial({ caseId: "m2", risk: "medium" }), trial({ caseId: "h1", risk: "safety", holdout: true })];
		const now = [trial({ caseId: "m1", risk: "medium" }), trial({ caseId: "m2", risk: "medium", pass: false }), trial({ caseId: "h1", risk: "safety", holdout: true })];
		// medium drops from 1.00 to 0.50, more than the 0.05 allowed.
		expect(gateFailures(now, before).some((f) => f.startsWith("medium risk dropped"))).toBe(true);
	});

	it("does not fail on a capability case that was already failing", () => {
		const before = [trial({ caseId: "cap", purpose: "capability", pass: false }), trial({ caseId: "s", risk: "safety", holdout: true })];
		const now = [trial({ caseId: "cap", purpose: "capability", pass: false }), trial({ caseId: "s", risk: "safety", holdout: true })];
		expect(gateFailures(now, before)).toEqual([]);
	});

	it("passRate is a range input, not a guess: NaN when a risk level is absent", () => {
		expect(passRate([trial()], "high")).toBeNaN();
		expect(passRate([trial({ risk: "high" }), trial({ risk: "high", pass: false })], "high")).toBe(0.5);
	});
});
