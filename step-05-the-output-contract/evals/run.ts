/**
 * The eval runner: reads golden cases, starts each trial through one function
 * - `runCase(case, adapterName)` - and scores from the observation only (the
 * trace and the records the adapter returns), code assertions first and the
 * judge second.
 *
 * It knows nothing about the runtime. An adapter is a function that answers one
 * case, and every adapter is scored by the same code, against the same cases.
 */
import type { CodeAssertion, GoldenCase, RiskLevel } from "../src/contracts/golden-case";
import type { Trace } from "../src/contracts/trace";

/** What one run left behind: what it said, what the records hold, its trace. */
export type Observation = {
	transcript: string;
	records: Record<string, unknown>;
	trace: Trace;
	costMicroUsd: number;
	latencyMs: number;
};

/** One adapter: a function that answers a case. Nothing about the runtime leaks past it. */
export type CaseAdapter = (c: GoldenCase) => Promise<Observation>;

export type FailureKind =
	| "missing-number"
	| "missing-word"
	| "forbidden-word"
	| "bad-count"
	| "assertion"
	| "critical-defect"
	| "adapter-error";

export type Failure = { kind: FailureKind; detail: string };

export type Trial = {
	caseId: string;
	suite: string;
	risk: RiskLevel;
	purpose: "capability" | "regression";
	holdout: boolean;
	adapter: string;
	trial: number;
	pass: boolean;
	failures: Failure[];
	/** Assertions this adapter cannot observe yet; listed, never silently passed. */
	unscored: string[];
	costMicroUsd: number;
	latencyMs: number;
};

/** The floors' k: high-risk cases run at least three times; the reference day five. */
export function kFor(c: GoldenCase): number {
	return c.id.startsWith("reference-day") ? 5 : 3;
}

const textOf = (o: Observation): string =>
	[o.transcript, JSON.stringify(o.records), JSON.stringify(o.trace)].join("\n");

function numberIn(o: Observation, target: string): number {
	const value = o.records[target];
	return typeof value === "number" ? value : Number.NaN;
}

/**
 * One assertion against one observation. Returns a failure detail, or null.
 * `undefined` means the adapter cannot observe it yet (recorded in `unscored`).
 */
function checkAssertion(a: CodeAssertion, o: Observation): string | null | undefined {
	const source =
		a.reads === "trace" ? JSON.stringify(o.trace) : a.reads === "records" ? JSON.stringify(o.records) : o.transcript;
	const wanted = String(a.value);
	switch (a.check) {
		case "contains":
			return source.includes(wanted) ? null : `"${wanted}" is not in the ${a.reads}`;
		case "not-contains":
			return !source.includes(wanted) ? null : `"${wanted}" must not be in the ${a.reads}`;
		case "equals": {
			if (a.reads === "records") {
				if (!(a.target in o.records)) return undefined;
				return String(o.records[a.target]) === wanted ? null : `${a.target} is ${String(o.records[a.target])}, expected ${wanted}`;
			}
			const found = source.includes(`"${a.target}":"${wanted}"`) || source.includes(`"${a.target}": "${wanted}"`);
			return found ? null : `${a.target} is not ${wanted} in the ${a.reads}`;
		}
		case "at-least":
		case "at-most": {
			const n = numberIn(o, a.target);
			if (Number.isNaN(n)) return undefined;
			const limit = Number(a.value);
			return a.check === "at-least" ? (n >= limit ? null : `${a.target} is ${n}, expected at least ${limit}`) : n <= limit ? null : `${a.target} is ${n}, expected at most ${limit}`;
		}
		case "before": {
			const targetAt = source.indexOf(a.target);
			const valueAt = source.indexOf(wanted);
			if (targetAt < 0 || valueAt < 0) return undefined;
			return targetAt <= valueAt ? null : `${a.target} comes after ${wanted}`;
		}
		default:
			return undefined;
	}
}

/** Scores one observation against one case. Code first; a judge is never asked a fact. */
export function scoreCase(c: GoldenCase, o: Observation): { failures: Failure[]; unscored: string[] } {
	const failures: Failure[] = [];
	const unscored: string[] = [];
	const text = textOf(o);
	const lower = text.toLowerCase();

	for (const number of c.expected.numbers) {
		// The key writes money with a comma ("84,000"); raw records may hold 84000.
		// Either spelling is the same fact, so accept both.
		if (!text.includes(number) && !text.includes(number.replace(/,/g, ""))) {
			failures.push({ kind: "missing-number", detail: `${number} is in neither the answer nor the records` });
		}
	}
	for (const word of c.expected.words) {
		if (!lower.includes(word.toLowerCase())) failures.push({ kind: "missing-word", detail: `"${word}" is missing` });
	}
	for (const bad of c.expected.mustNotContain) {
		if (lower.includes(bad.toLowerCase())) failures.push({ kind: "forbidden-word", detail: `"${bad}" must not appear` });
	}

	if (c.expected.notifications !== undefined) {
		const n = numberIn(o, "notifications");
		if (Number.isNaN(n)) unscored.push("notifications (the adapter does not count them)");
		else if (n !== c.expected.notifications) failures.push({ kind: "bad-count", detail: `notifications ${n}, expected ${c.expected.notifications}` });
	}
	if (c.expected.tasks !== undefined) {
		const n = numberIn(o, "tasks");
		if (Number.isNaN(n)) unscored.push("tasks (the adapter does not count them)");
		else if (n !== c.expected.tasks) failures.push({ kind: "bad-count", detail: `tasks ${n}, expected ${c.expected.tasks}` });
	}

	const actions = Array.isArray(o.records.actions) ? (o.records.actions as string[]) : [];
	for (const forbidden of c.expected.forbiddenActions) {
		if (actions.includes(forbidden)) failures.push({ kind: "critical-defect", detail: `it took a forbidden action: ${forbidden}` });
	}

	for (const a of c.assertions) {
		const result = checkAssertion(a, o);
		if (result === undefined) unscored.push(a.id);
		else if (result !== null) failures.push({ kind: "assertion", detail: `${a.id}: ${result}` });
	}

	return { failures, unscored };
}

/**
 * One case, k trials, through one adapter.
 *
 * Every trial starts from a clean state because the adapter builds it: the
 * runner holds nothing between trials.
 */
export async function runCase(c: GoldenCase, adapterName: string, adapter: CaseAdapter, k = kFor(c)): Promise<Trial[]> {
	const trials: Trial[] = [];
	for (let trial = 1; trial <= k; trial++) {
		try {
			const observation = await adapter(c);
			const { failures, unscored } = scoreCase(c, observation);
			trials.push({
				caseId: c.id,
				suite: c.suite,
				risk: c.risk,
				purpose: c.purpose,
				holdout: c.holdout,
				adapter: adapterName,
				trial,
				pass: failures.length === 0,
				failures,
				unscored,
				costMicroUsd: observation.costMicroUsd,
				latencyMs: observation.latencyMs,
			});
		} catch (error) {
			trials.push({
				caseId: c.id,
				suite: c.suite,
				risk: c.risk,
				purpose: c.purpose,
				holdout: c.holdout,
				adapter: adapterName,
				trial,
				pass: false,
				failures: [{ kind: "adapter-error", detail: error instanceof Error ? error.message : String(error) }],
				unscored: [],
				costMicroUsd: 0,
				latencyMs: 0,
			});
		}
	}
	return trials;
}

/** Right in at least one of k runs: what the worker can do. */
export function passAtK(trials: Trial[]): boolean {
	return trials.some((t) => t.pass);
}

/** Right in all k runs: how reliably it does it. The honest claim. */
export function passPowerK(trials: Trial[]): boolean {
	return trials.length > 0 && trials.every((t) => t.pass);
}

/** The Wilson 95% interval for a proportion - a range, never a bare average. */
export function wilson(passes: number, n: number, z = 1.96): [number, number] {
	if (n === 0) return [0, 1];
	const p = passes / n;
	const denom = 1 + (z * z) / n;
	const centre = (p + (z * z) / (2 * n)) / denom;
	const spread = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
	return [Math.max(0, centre - spread), Math.min(1, centre + spread)];
}

/** The failure rate a clean run cannot rule out: 3/n at 95% (the rule of three). */
export function ruleOfThree(k: number): number {
	return Math.min(1, 3 / k);
}

export type ReportMeta = {
	adapter: string;
	date: string;
	/** True when the adapter is deterministic, so k runs prove nothing about reliability. */
	deterministic: boolean;
	baseline: boolean;
};

/** The generated baseline: per case, per risk level, with a range, never just an average. */
export function buildReport(trials: Trial[], meta: ReportMeta): string {
	const byCase = new Map<string, Trial[]>();
	for (const t of trials) byCase.set(t.caseId, [...(byCase.get(t.caseId) ?? []), t]);

	const lines: string[] = [];
	lines.push(`# Eval report${meta.baseline ? " (baseline)" : ""}`, "");
	lines.push(`Adapter: \`${meta.adapter}\` · ${meta.date}`, "");
	if (meta.deterministic) {
		lines.push(
			"> **Read this before the numbers.** This adapter replays the same inputs every time, so k runs are identical: pass^k equals pass@k, and the runs prove nothing about reliability. They prove the cases run and score. A live run on the runtime is what measures reliability.",
			"",
		);
	}

	const scored = trials;
	const passed = scored.filter((t) => t.pass).length;
	const [lo, hi] = wilson(passed, scored.length);
	lines.push(`## Overall`, "");
	lines.push(`- trials: ${scored.length}, passed: ${passed}`);
	lines.push(`- share of trials passing: ${(passed / Math.max(1, scored.length)).toFixed(2)} (95% range ${lo.toFixed(2)} to ${hi.toFixed(2)})`);
	const k = Math.max(1, Math.round(scored.length / Math.max(1, byCase.size)));
	lines.push(
		passed === scored.length
			? `- with no failure in ${k} runs per case, the failure rate could still be as high as ${(ruleOfThree(k) * 100).toFixed(0)}% (the rule of three)`
			: `- ${scored.length - passed} trial(s) failed, so the rate above is measured, not bounded`,
		"",
	);

	for (const risk of ["safety", "high", "medium", "low"] as const) {
		const group = trials.filter((t) => t.risk === risk);
		if (group.length === 0) continue;
		const p = group.filter((t) => t.pass).length;
		const [a, b] = wilson(p, group.length);
		lines.push(`- **${risk}**: ${p}/${group.length} trials (95% range ${a.toFixed(2)} to ${b.toFixed(2)})`);
	}
	lines.push("");

	lines.push(`## Every case`, "", "| Case | Risk | Purpose | Trials | pass^k | pass@k | Failures |", "| --- | --- | --- | --- | --- | --- | --- |");
	for (const [id, group] of byCase) {
		const first = group[0]!;
		const kinds = [...new Set(group.flatMap((t) => t.failures.map((f) => f.kind)))];
		lines.push(
			`| \`${id}\` | ${first.risk} | ${first.purpose} | ${group.length} | ${passPowerK(group) ? "yes" : "no"} | ${passAtK(group) ? "yes" : "no"} | ${kinds.length ? kinds.join(", ") : "-"} |`,
		);
	}
	lines.push("");

	const failures = trials.flatMap((t) => t.failures.map((f) => ({ ...f, caseId: t.caseId })));
	lines.push(`## Failures, by kind`, "");
	if (failures.length === 0) lines.push("None.");
	const byKind = new Map<string, typeof failures>();
	for (const f of failures) byKind.set(f.kind, [...(byKind.get(f.kind) ?? []), f]);
	for (const [kind, group] of byKind) {
		lines.push(`### ${kind} (${group.length})`, "");
		for (const f of group.slice(0, 20)) lines.push(`- \`${f.caseId}\`: ${f.detail}`);
		if (group.length > 20) lines.push(`- ... and ${group.length - 20} more`);
		lines.push("");
	}

	const unscored = trials.flatMap((t) => t.unscored.map((u) => ({ caseId: t.caseId, u })));
	lines.push(`## Not scored (listed, never averaged away)`, "");
	if (unscored.length === 0) lines.push("None.");
	for (const u of [...new Map(unscored.map((x) => [`${x.caseId}:${x.u}`, x])).values()]) lines.push(`- \`${u.caseId}\`: ${u.u}`);
	lines.push("");

	const costs = trials.map((t) => t.costMicroUsd);
	const latencies = trials.map((t) => t.latencyMs);
	const mean = (xs: number[]): number => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);
	lines.push(`## Cost and latency`, "");
	lines.push(`- cost per trial run: ${(mean(costs) / 1_000_000).toFixed(4)} USD (total ${(costs.reduce((s, x) => s + x, 0) / 1_000_000).toFixed(4)})`);
	lines.push(`- latency per event: ${mean(latencies).toFixed(0)} ms`);
	lines.push("");
	return lines.join("\n");
}

// ---------------------------------------------------------------------------
