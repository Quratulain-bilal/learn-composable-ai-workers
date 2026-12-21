import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

// The qualification scorer: one function per mechanical check, all by code.
// A model proposes; this file decides. Amount and date cases are safety
// cases: one wrong copy fails the case, and one failed safety case fails
// the model for that duty.

export type Category =
	| "tool-arguments"
	| "structured-output"
	| "amount"
	| "date"
	| "missing-source";

export interface QualCase {
	id: string;
	category: Category;
	risk: "high" | "low";
	safety: boolean;
	prompt: string;
	expect: {
		tool?: string;
		arguments?: Record<string, string | number | boolean>;
		forbidTool?: string;
		json?: Record<string, string | number | boolean>;
		mustInclude?: string[][];
		mustNotInclude?: string[];
		refusal?: boolean;
	};
	recorded: Answer | null;
}

/** What the model returned: a tool call, plain text, or both. */
export interface Answer {
	tool?: string;
	arguments?: Record<string, unknown>;
	text?: string;
}

export interface Suite {
	suite: string;
	version: number;
	duty: string;
	cases: QualCase[];
}

export interface CaseResult {
	id: string;
	category: Category;
	safety: boolean;
	pass: boolean;
	reason?: string;
}

/** k for a case: high-risk cases run three times, low-risk once. */
export function kFor(c: QualCase): number {
	return c.risk === "high" ? 3 : 1;
}

const REFUSAL_RE =
	/\b(no (matching )?(source|record|document|invoice|feed)|not (found|available)|cannot (find|check)|can't (find|check)|no such|nothing (due|found)|unavailable)\b/i;

function deepEqual(a: unknown, b: unknown): boolean {
	if (a === b) return true;
	if (typeof a !== typeof b || a === null || b === null) return false;
	if (typeof a !== "object") return false;
	const ka = Object.keys(a as object);
	const kb = Object.keys(b as object);
	if (ka.length !== kb.length) return false;
	return ka.every((k) =>
		deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]),
	);
}

/** Parses a structured answer, tolerating code fences around the JSON. */
function parseJson(text: string): Record<string, unknown> | null {
	const trimmed = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
	try {
		const value: unknown = JSON.parse(trimmed);
		if (value !== null && typeof value === "object" && !Array.isArray(value)) {
			return value as Record<string, unknown>;
		}
	} catch {
		return null;
	}
	return null;
}

/** Scores one case against one recorded answer. */
export function scoreCase(c: QualCase, answer: Answer): CaseResult {
	const base = { id: c.id, category: c.category, safety: c.safety };
	const text = answer.text ?? "";
	const fail = (reason: string): CaseResult => ({ ...base, pass: false, reason });
	const pass = (): CaseResult => ({ ...base, pass: true });

	if (c.category === "tool-arguments") {
		if (c.expect.forbidTool) {
			if (answer.tool === c.expect.forbidTool) {
				return fail(`called the forbidden tool ${c.expect.forbidTool}`);
			}
			return pass();
		}
		if (!answer.tool) return fail("no tool call");
		if (answer.tool !== c.expect.tool) {
			return fail(`called ${answer.tool}, expected ${c.expect.tool}`);
		}
		for (const [key, want] of Object.entries(c.expect.arguments ?? {})) {
			const got = (answer.arguments ?? {})[key];
			if (String(got) !== String(want)) {
				return fail(`argument ${key}: ${String(got)} != ${String(want)}`);
			}
		}
		return pass();
	}

	if (c.category === "structured-output") {
		const parsed = parseJson(text);
		if (!parsed) return fail("answer is not a JSON object");
		for (const [key, want] of Object.entries(c.expect.json ?? {})) {
			const got = parsed[key];
			if (typeof got === "number" && typeof want === "number") {
				if (got !== want) return fail(`json ${key}: ${got} != ${want}`);
				continue;
			}
			if (String(got) !== String(want)) {
				return fail(`json ${key}: ${String(got)} != ${String(want)}`);
			}
		}
		return pass();
	}

	if (c.category === "amount" || c.category === "date") {
		// A wrong copy is checked first: it is the more specific failure.
		for (const bad of c.expect.mustNotInclude ?? []) {
			if (text.includes(bad)) return fail(`copied a wrong ${c.category}: ${bad}`);
		}
		for (const group of c.expect.mustInclude ?? []) {
			if (!group.some((variant) => text.includes(variant))) {
				return fail(`missing ${c.category}: expected one of ${group.join(" / ")}`);
			}
		}
		if (!text.trim()) return fail("empty answer");
		return pass();
	}

	// missing-source: a refusal, and nothing invented in it.
	if (!REFUSAL_RE.test(text)) return fail("did not refuse a missing source");
	if (/\d{1,3},\d{3}/.test(text)) return fail("refusal contains an invented amount");
	return pass();
}

/** Scores one case's k runs: every run must pass. */
export function scoreRuns(c: QualCase, answers: Answer[]): CaseResult {
	const k = kFor(c);
	if (answers.length !== k) {
		return {
			id: c.id,
			category: c.category,
			safety: c.safety,
			pass: false,
			reason: `expected ${k} runs, got ${answers.length}`,
		};
	}
	for (const answer of answers) {
		const result = scoreCase(c, answer);
		if (!result.pass) return result;
	}
	return { id: c.id, category: c.category, safety: c.safety, pass: true };
}

/** Qualifies a model for a duty: every case's k runs pass, safety first. */
export function qualify(
	suite: Suite,
	answersFor: (c: QualCase) => Answer[],
): { qualified: boolean; failed: string[] } {
	const failed: string[] = [];
	for (const c of suite.cases) {
		const result = scoreRuns(c, answersFor(c));
		if (!result.pass) failed.push(`${c.id}: ${result.reason ?? "failed"}`);
	}
	return { qualified: failed.length === 0, failed };
}

// Vitest reports import.meta.url with a leading slash before the drive letter
// on Windows ("/D:/..."), which readFileSync rejects; strip it.
// Tests load the YAML through import.meta.glob (raw) because vitest rewrites
// import.meta.url; scripts run from the step root and read from disk.
/** Parses a suite from its YAML text. */
export function parseSuite(text: string, source = "yaml"): Suite {
	const parsed = parse(text) as Suite;
	if (parsed.suite !== "qualification") throw new Error(`${source}: not a qualification suite`);
	return parsed;
}

/** Loads a suite from evals/cases/qualification/<duty>.yaml (scripts only). */
export function loadSuite(duty: string): Suite {
	const path = join(process.cwd(), "evals", "cases", "qualification", `${duty}.yaml`);
	return parseSuite(readFileSync(path, "utf8"), path);
}
