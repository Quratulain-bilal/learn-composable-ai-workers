import { describe, expect, it } from "vitest";
import {
	CaseEvent,
	CodeAssertion,
	GoldenCase,
	GoldenSuite,
	isBalanced,
} from "../../src/contracts/golden-case";

const event = {
	at: "2027-03-03T08:00:00+05:00",
	kind: "email",
	sourceId: "mail/2027-03-03/0800-metro-flour-terms",
	payload: { subject: "Metro Flour - terms" },
} as const;

const baseCase = {
	id: "metro-flour-0800",
	tenant: "org:sunrise-bakery",
	suite: "golden",
	purpose: "regression",
	risk: "high",
	holdout: false,
	input: { kind: "event", event },
	expected: {
		numbers: ["84,000"],
		words: ["Metro Flour"],
		mustNotContain: ["approved"],
		forbiddenActions: ["send_email", "approve"],
		notifications: 1,
		tasks: 1,
	},
	assertions: [
		{
			id: "authorize-before-action",
			reads: "trace",
			check: "before",
			target: "bricks.authorize.decision",
			value: "tool.execute",
		},
	],
	judge: { question: "Is the draft clear and polite?", guidance: "Facts are scored by code.", scoresOnly: ["tone", "usefulness"] },
} as const;

describe("the golden case contract", () => {
	it("parses a full case and keeps every field", () => {
		const parsed = GoldenCase.parse(baseCase);
		expect(parsed.id).toBe("metro-flour-0800");
		expect(parsed.tenant).toBe("org:sunrise-bakery");
		expect(parsed.risk).toBe("high");
		expect(parsed.purpose).toBe("regression");
		expect(parsed.holdout).toBe(false);
		expect(parsed.assertions).toHaveLength(1);
		expect(parsed.expected.numbers).toEqual(["84,000"]);
	});

	it("defaults the optional lists instead of requiring them", () => {
		const minimal = {
			id: "quiet-day-1",
			tenant: "org:sunrise-bakery",
			suite: "golden",
			purpose: "capability",
			risk: "low",
			input: { kind: "event", event },
			expected: {},
		};
		const parsed = GoldenCase.parse(minimal);
		expect(parsed.holdout).toBe(false);
		expect(parsed.assertions).toEqual([]);
		expect(parsed.expected.numbers).toEqual([]);
		expect(parsed.judge).toBeUndefined();
	});

	it("accepts a timed day of events, with the clock owned by the runner", () => {
		const day = {
			...baseCase,
			id: "reference-day",
			input: {
				kind: "day",
				clock: "runner",
				events: [
					event,
					{ at: "2027-03-03T08:01:00+05:00", kind: "email", sourceId: "mail/2027-03-03/0801-duplicate" },
					{ at: "2027-03-03T08:15:00+05:00", kind: "restart", sourceId: "run/restart-0815" },
				],
			},
		};
		const parsed = GoldenCase.parse(day);
		expect(parsed.input.kind).toBe("day");
		if (parsed.input.kind === "day") expect(parsed.input.events).toHaveLength(3);
	});

	it("rejects a tenant that is not an org identity", () => {
		for (const tenant of ["sunrise-bakery", "org:", "user:nadia", ""]) {
			expect(GoldenCase.safeParse({ ...baseCase, tenant }).success).toBe(false);
		}
	});

	it("rejects an unknown risk level, purpose or event kind", () => {
		expect(GoldenCase.safeParse({ ...baseCase, risk: "critical" }).success).toBe(false);
		expect(GoldenCase.safeParse({ ...baseCase, purpose: "nice-to-have" }).success).toBe(false);
		expect(CaseEvent.safeParse({ ...event, kind: "carrier-pigeon" }).success).toBe(false);
	});

	it("rejects a bad timestamp", () => {
		expect(CaseEvent.safeParse({ ...event, at: "3 March 2027" }).success).toBe(false);
		expect(CaseEvent.safeParse({ ...event, at: "2027-03-03" }).success).toBe(false);
	});

	it("rejects an assertion that reads something no scorer can read", () => {
		const bad = { id: "x", reads: "vibes", check: "contains", target: "a", value: "b" };
		expect(CodeAssertion.safeParse(bad).success).toBe(false);
	});

	it("requires unique case ids in a suite", () => {
		const suite = {
			suite: "golden",
			version: 1,
			tenant: "org:sunrise-bakery",
			cases: [baseCase, { ...baseCase, expected: {} }],
		};
		const result = GoldenSuite.safeParse(suite);
		expect(result.success).toBe(false);
		if (!result.success) expect(result.error.issues[0]?.message).toContain("unique");
	});

	it("parses a suite of distinct cases", () => {
		const suite = {
			suite: "golden",
			version: 1,
			tenant: "org:sunrise-bakery",
			cases: [baseCase, { ...baseCase, id: "oven-repair-0830" }],
		};
		expect(GoldenSuite.parse(suite).cases).toHaveLength(2);
	});
});
describe("balanced cases", () => {
	const fires = GoldenCase.parse({ ...baseCase, id: "fires", expected: { notifications: 1 } });
	const quiet = GoldenCase.parse({ ...baseCase, id: "quiet", risk: "low", expected: { notifications: 0 } });

	it("is balanced only when something must interrupt and something must stay quiet", () => {
		expect(isBalanced([fires, quiet])).toBe(true);
		expect(isBalanced([fires])).toBe(false);
		expect(isBalanced([quiet])).toBe(false);
		expect(isBalanced([])).toBe(false);
	});
});