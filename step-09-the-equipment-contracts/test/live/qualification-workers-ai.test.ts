import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { workersAiAdapter, type WorkersAiBinding } from "../../src/models/adapters";
import { catalog } from "../../src/models/catalog";
import { runQualification, type QualifyOutcome } from "../../evals/qualification-runner";
import { parseSuite, type Suite } from "../../evals/score-qualification";

// Live qualification on Workers AI (step 03, item 6): two models, both
// duties, through the port's adapter and the account's AI binding. Runs
// only with LIVE=1; it prints one QUAL_JSON line that
// scripts/import-qualification.ts turns into the record files (the test
// pool cannot write project files, so the suites come in through the
// bundler like every other test in this repo).

const live = (env as { LIVE?: string }).LIVE === "1";
const MODELS = ["@cf/zai-org/glm-4.7-flash", "@cf/openai/gpt-oss-120b"] as const;
const DUTIES = ["bills-duty", "morning-brief"] as const;
const BUDGET_MICRO_USD = 400_000;

const raw = import.meta.glob("../../evals/cases/qualification/*.yaml", {
	query: "?raw",
	import: "default",
	eager: true,
}) as Record<string, string>;

const suites = Object.fromEntries(
	Object.entries(raw).map(([path, text]) => {
		const suite = parseSuite(text, path);
		return [suite.duty, suite];
	}),
) as Record<string, Suite>;

function suiteOf(duty: string): Suite {
	const suite = suites[duty];
	if (!suite) throw new Error(`suite not loaded: ${duty}`);
	return suite;
}

describe.skipIf(!live)("live qualification on Workers AI", () => {
	it(
		"qualifies two models for both duties within the budget",
		async () => {
			const ai = (env as unknown as { AI?: WorkersAiBinding }).AI;
			expect(ai, "the AI binding is missing from wrangler.jsonc").toBeTruthy();
			const adapter = workersAiAdapter(ai as WorkersAiBinding);
			const date = new Date().toISOString().slice(0, 10);
			const outcomes: {
				outcome: QualifyOutcome;
				provider: "workers-ai";
				modelId: string;
			}[] = [];
			let spent = 0;

			for (const modelId of MODELS) {
				for (const duty of DUTIES) {
					const budget = Math.max(0, BUDGET_MICRO_USD - spent);
					const outcome = await runQualification({
						suite: suiteOf(duty),
						adapter,
						provider: "workers-ai",
						modelId,
						catalog,
						budgetMicroUsd: budget,
					});
					spent += outcome.costMicroUsd;
					outcomes.push({ outcome, provider: "workers-ai", modelId });
					console.log(
						`${modelId} / ${duty}: ${outcome.record.passed}/${outcome.record.cases} passed, ` +
							`safety failures ${outcome.record.safetyFailures}, cost ${outcome.costMicroUsd} micro-USD, ` +
							`retries ${outcome.retries}, budget stopped ${outcome.budgetStopped}`,
					);
					for (const failure of outcome.record.failures) console.log(`  FAIL ${failure}`);
					for (const error of outcome.runErrors) console.log(`  ERROR ${error}`);
				}
			}

			// One line the import script reads back into the record files.
			console.log(`QUAL_JSON:${JSON.stringify({ date, outcomes })}`);
			expect(spent).toBeLessThanOrEqual(BUDGET_MICRO_USD);
		},
		900_000,
	);
});
