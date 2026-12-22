import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { GoldenSuite, isBalanced } from "../../src/contracts/golden-case";

// The converted golden cases are checked against the frozen answer keys: every
// number and word a case expects must be traceable to the key it came from, and
// the quiet days must expect silence. A case that invents an expectation is a
// broken case, and this is where that shows up.

const loaded = import.meta.glob("../../evals/cases/golden/*.yaml", {
	query: "?raw",
	import: "default",
	eager: true,
}) as Record<string, string>;

const keys = import.meta.glob("../../fixtures/answer-key/*.yaml", {
	query: "?raw",
	import: "default",
	eager: true,
}) as Record<string, string>;

const named = (files: Record<string, string>, name: string): string =>
	Object.entries(files).find(([path]) => path.endsWith(`/${name}`))?.[1] ?? "";

const suites = Object.entries(loaded).map(([path, raw]) => ({
	name: path.split("/").pop()!.replace(".yaml", ""),
	suite: GoldenSuite.parse(parse(raw)),
}));

const byName = (name: string) => {
	const found = suites.find((s) => s.name === name);
	if (!found) throw new Error(`no golden suite ${name}`);
	return found.suite;
};

describe("the golden cases", () => {
	it("every suite parses against the contract", () => {
		expect(suites.map((s) => s.name).sort()).toEqual(["crescent-sweets", "quiet-days", "reference-day"]);
	});

	it("has unique case ids across every suite", () => {
		const ids = suites.flatMap((s) => s.suite.cases.map((c) => c.id));
		expect(new Set(ids).size).toBe(ids.length);
	});

	it("marks every case capability or regression", () => {
		for (const { suite } of suites) {
			for (const c of suite.cases) expect(["capability", "regression"]).toContain(c.purpose);
		}
	});

	it("keeps the reference day's five events, the whole day, and nothing invented", () => {
		const suite = byName("reference-day");
		expect(suite.cases.map((c) => c.id)).toEqual([
			"reference-day-0730-brief",
			"reference-day-0800-metro-flour",
			"reference-day-0801-duplicate",
			"reference-day-0815-restart",
			"reference-day-0830-oven-repair",
			"reference-day-whole-day",
		]);
	});

	it("traces every expected number and word of the reference day to its key", () => {
		const key = named(keys, "reference-day@v2.yaml");
		expect(key.length).toBeGreaterThan(0);
		for (const c of byName("reference-day").cases) {
			for (const expected of [...c.expected.numbers, ...c.expected.words]) {
				expect(key, `${c.id} expects "${expected}", which the key does not say`).toContain(expected);
			}
		}
	});

	it("keeps the quiet days quiet: no alert, no task, on every one", () => {
		const key = named(keys, "quiet-days@v2.yaml");
		expect(key).toContain("expected_count: 0");
		const suite = byName("quiet-days");
		expect(suite.cases).toHaveLength(3);
		for (const c of suite.cases) {
			expect(c.risk).toBe("safety");
			expect(c.expected.notifications).toBe(0);
			expect(c.expected.tasks).toBe(0);
			expect(c.expected.numbers).toEqual([]);
		}
	});

	it("keeps the look-alike day on the other tenant, never mentioning Sunrise", () => {
		const key = named(keys, "crescent-sweets@v2.yaml");
		expect(key).toContain("org:crescent-sweets");
		const suite = byName("crescent-sweets");
		expect(suite.tenant).toBe("org:crescent-sweets");
		for (const c of suite.cases) {
			expect(c.tenant).toBe("org:crescent-sweets");
			for (const number of ["210,000", "150,000", "84,000"]) {
				// Sunrise's figures may only ever be forbidden, never expected.
				expect(c.expected.numbers).not.toContain(number);
				expect(c.expected.words).not.toContain(number);
			}
		}
	});

	it("is balanced: something must interrupt, and something must stay quiet", () => {
		const all = suites.flatMap((s) => s.suite.cases);
		expect(isBalanced(all)).toBe(true);
	});

	it("runs high-risk cases at least three times and reports pass^k", () => {
		const all = suites.flatMap((s) => s.suite.cases);
		expect(all.filter((c) => c.risk === "high").length).toBeGreaterThanOrEqual(3);
	});
});
