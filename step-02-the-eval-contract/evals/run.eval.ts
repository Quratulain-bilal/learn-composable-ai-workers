/**
 * The eval entry: runs every golden case through the sources adapter (and the
 * sealed holdout when its key is present) and writes the baseline.
 *
 *   npm run evals
 *
 * It runs in a node environment (evals/vitest.evals.config.ts), not the Workers
 * pool, because it writes evals/report.md and evals/results.json. The adapter
 * only reads the sources' pure modules, and `runCase` is the same function every
 * adapter goes through.
 *
 * No model is called here: this is the recorded-answers path. `--live` needs an
 * approved budget and is refused without one.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parse } from "yaml";
import { GoldenSuite } from "../src/contracts/golden-case";
import { openHoldout } from "./holdout";
import { buildReport, runCase, type Trial } from "./run";
import { sourcesAdapter } from "./sources-adapter";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

/** The holdout key: a CI secret in a real submission, `.env` locally (git-ignored). */
function holdoutKey(): string | undefined {
	if (process.env.HOLDOUT_KEY) return process.env.HOLDOUT_KEY;
	for (const file of [join(ROOT, ".env"), join(ROOT, "..", ".env")]) {
		if (!existsSync(file)) continue;
		const found = /^HOLDOUT_KEY=(.+)$/m.exec(readFileSync(file, "utf8"))?.[1]?.trim();
		if (found) return found;
	}
	return undefined;
}

it("runs every golden case and writes the baseline", async () => {
	const dir = join(ROOT, "evals", "cases", "golden");
	const suites = readdirSync(dir)
		.filter((f) => f.endsWith(".yaml"))
		.sort()
		.map((f) => GoldenSuite.parse(parse(readFileSync(join(dir, f), "utf8"))));

	const sealed = join(ROOT, "evals", "holdout", "golden-holdout.yaml.enc");
	const key = holdoutKey();
	const holdout = key && existsSync(sealed) ? openHoldout(readFileSync(sealed, "utf8"), key) : [];
	if (holdout.length === 0) console.warn("holdout: not scored (no HOLDOUT_KEY)");

	const trials: Trial[] = [];
	for (const suite of [...suites, ...holdout]) {
		for (const c of suite.cases) trials.push(...(await runCase(c, "sources", sourcesAdapter)));
	}
	expect(trials.length).toBeGreaterThan(0);

	const report = buildReport(trials, {
		adapter: "sources",
		date: new Date().toISOString().slice(0, 10),
		// The same inputs every time: k runs are identical, and say nothing about reliability.
		deterministic: true,
		baseline: true,
	});
	writeFileSync(join(ROOT, "evals", "report.md"), report);
	writeFileSync(join(ROOT, "evals", "results.json"), JSON.stringify(trials, null, 2) + "\n");

	const passed = trials.filter((t) => t.pass).length;
	console.log(`ran ${trials.length} trials: ${passed} passed, ${trials.length - passed} failed`);
});
