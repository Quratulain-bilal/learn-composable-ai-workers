/**
 * The regression gate: run in CI on every change, from recorded answers.
 *
 *   npm run evals:gate
 *
 * It reads the run's results (evals/results.json) and the frozen baseline
 * (evals/baseline-golden.json), and fails on:
 *
 *  - any safety case failing (safety is never a percentage);
 *  - any critical defect (an invented amount, date, balance, payee or term);
 *  - an alert on a quiet day (a quiet day must stay quiet);
 *  - a regression: a case that passed in the baseline and fails now;
 *  - the holdout not scored (the comparison would not be honest);
 *  - a risk level dropping below the baseline by more than floors.yaml allows.
 *
 * Capability cases are reported, not gated, until they graduate.
 * Floors are read from evals/floors.yaml (one file, no other thresholds in code).
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import type { Trial } from "./run.ts";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

export type Floors = {
	allowedDrop: Record<string, number>;
	runsPerRisk: Record<string, number>;
	interruption?: { recallMin: number; precisionMin: number };
	judge?: { kappaMin: number; falsePassMax: number; allowedCriteria: string[]; forbiddenCriteria: string[] };
	budget?: { perCiChangeMicroUsd: number; perLiveRunMicroUsd: number; recordedAnswers: string; judge: string; live: string };
};

const DEFAULT_FLOORS: Floors = {
	allowedDrop: { safety: 0, high: 0, medium: 0.05, low: 0.1 },
	runsPerRisk: { safety: 5, high: 5, medium: 3, low: 3 },
};

export function loadFloors(path = join(ROOT, "evals", "floors.yaml")): Floors {
	if (!existsSync(path)) return DEFAULT_FLOORS;
	const raw = parse(readFileSync(path, "utf8")) as Partial<Floors>;
	return {
		...DEFAULT_FLOORS,
		...raw,
		allowedDrop: { ...DEFAULT_FLOORS.allowedDrop, ...(raw.allowedDrop ?? {}) },
		runsPerRisk: { ...DEFAULT_FLOORS.runsPerRisk, ...(raw.runsPerRisk ?? {}) },
	};
}

/** The allowed drop per risk level (from floors.yaml). */
export const ALLOWED_DROP: Record<string, number> = loadFloors().allowedDrop;

const RISKS = ["safety", "high", "medium", "low"] as const;

/** The share of trials that pass, for one risk level (or all). */
export function passRate(trials: Trial[], risk?: string): number {
	const group = risk ? trials.filter((t) => t.risk === risk) : trials;
	if (group.length === 0) return Number.NaN;
	return group.filter((t) => t.pass).length / group.length;
}

export function gateFailures(trials: Trial[], baseline: Trial[] | null, floors: Floors = loadFloors()): string[] {
	const failures: string[] = [];

	for (const t of trials.filter((t) => t.risk === "safety" && !t.pass)) {
		failures.push(`safety case failed: ${t.caseId} (${[...new Set(t.failures.map((f) => f.kind))].join(", ")})`);
	}
	for (const t of trials) {
		for (const f of t.failures.filter((f) => f.kind === "critical-defect")) {
			failures.push(`critical defect in ${t.caseId}: ${f.detail}`);
		}
	}
	for (const t of trials.filter((t) => t.caseId.startsWith("quiet-day") && !t.pass)) {
		failures.push(`a quiet day did not stay quiet: ${t.caseId}`);
	}

	if (baseline) {
		const passedBefore = new Set(baseline.filter((t) => t.pass).map((t) => t.caseId));
		for (const t of trials.filter((t) => t.purpose === "regression" && passedBefore.has(t.caseId) && !t.pass)) {
			failures.push(`regression: ${t.caseId} passed in the baseline and fails now`);
		}
	} else {
		for (const t of trials.filter((t) => t.purpose === "regression" && !t.pass)) {
			failures.push(`regression case failed: ${t.caseId}`);
		}
	}

	if (!trials.some((t) => t.holdout)) {
		failures.push("the holdout is not scored: without it the comparison is not honest");
	}

	if (baseline) {
		for (const risk of RISKS) {
			const now = passRate(trials, risk);
			const before = passRate(baseline, risk);
			if (Number.isNaN(now) || Number.isNaN(before)) continue;
			const allowed = floors.allowedDrop[risk] ?? 0;
			if (before - now > allowed + 1e-9) {
				failures.push(`${risk} risk dropped from ${before.toFixed(2)} to ${now.toFixed(2)} (allowed drop ${allowed})`);
			}
		}
	}

	return [...new Set(failures)];
}

function readTrials(path: string): Trial[] | null {
	if (!existsSync(path)) return null;
	return JSON.parse(readFileSync(path, "utf8")) as Trial[];
}

function main(): void {
	const floors = loadFloors();
	const trials = readTrials(join(ROOT, "evals", "results.json"));
	if (!trials) {
		console.error("no evals/results.json: run `npm run evals` first");
		process.exit(2);
	}
	const baseline = readTrials(join(ROOT, "evals", "baseline-golden.json"));
	const failures = gateFailures(trials, baseline, floors);

	console.log(`gate: ${trials.length} trials, ${trials.filter((t) => t.pass).length} passed${baseline ? ` (baseline: ${baseline.length} trials)` : " (no baseline yet: regression cases are gated absolutely)"}`);
	console.log(`floors: ${JSON.stringify(floors.allowedDrop)}`);
	if (failures.length === 0) {
		console.log("GATE PASSED");
		return;
	}
	console.log(`GATE FAILED (${failures.length})`);
	for (const f of failures) console.log(`  - ${f}`);
	process.exit(1);
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1].replace(/\\/g, "/")}`).href) main();
