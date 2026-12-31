/**
 * Live qualification for Workers AI (step 03, item 6): two models, both
 * duties, through the port's adapter over the account's REST API, scored
 * by code, inside a budget.
 *
 *   node --experimental-strip-types scripts/run-workers-qualification.ts
 *
 * Reads the Cloudflare CLI's OAuth token from its config and the account
 * id from CF_ACCOUNT_ID in the repository root .env (never committed).
 * Writes the run JSONs, the qualification records and the model-record
 * YAMLs under benchmarks/models/, after every model x duty.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { workersAiAdapter, workersAiRestBinding } from "../src/models/adapters.ts";
import { catalog } from "../src/models/catalog.ts";
import { runQualification, buildPayload, savePayload } from "../evals/qualification-runner.ts";
import { loadSuite } from "../evals/score-qualification.ts";

const BUDGET_MICRO_USD = 400_000; // $0.40 for the whole Workers AI run.
const MODELS = ["@cf/zai-org/glm-4.7-flash", "@cf/openai/gpt-oss-120b"] as const;
const DUTIES = ["bills-duty", "morning-brief"] as const;
// Both Workers AI models reason before they answer; 2000 leaves the
// answer room after the reasoning (Groq's free tier caps at 1000).
const MAX_TOKENS = 2000;

function rootEnv(name: string): string {
	const path = join(process.cwd(), "..", ".env");
	const match = new RegExp(`^${name}=(.+)$`, "m").exec(readFileSync(path, "utf8"));
	if (!match?.[1]) throw new Error(`${name} not found in ${path}`);
	return match[1].trim();
}

function cloudflareToken(): string {
	const path = join(process.env.APPDATA ?? "", "xdg.config", "cloudflare", "config", "default.json");
	const config = JSON.parse(readFileSync(path, "utf8")) as { oauth_token?: string };
	if (!config.oauth_token) throw new Error(`oauth_token not found in ${path}`);
	return config.oauth_token;
}

function argValue(flag: string): string | undefined {
	const index = process.argv.indexOf(flag);
	return index >= 0 ? process.argv[index + 1] : undefined;
}

async function main(): Promise<void> {
	const accountId = rootEnv("CF_ACCOUNT_ID");
	const onlyModel = argValue("--model");
	const onlyDuty = argValue("--duty");
	const models = onlyModel ? [onlyModel] : [...MODELS];
	const duties = onlyDuty ? [onlyDuty] : [...DUTIES];
	let spent = 0;

	for (const modelId of models) {
		for (const duty of duties) {
			// Re-read the token per duty: the CLI refreshes it while it runs.
			const adapter = workersAiAdapter(
				workersAiRestBinding({ accountId, apiToken: cloudflareToken() }),
			);
			const budget = Math.max(0, BUDGET_MICRO_USD - spent);
			console.log(`\n=== ${modelId} / ${duty} (budget left ${budget} micro-USD) ===`);
			const outcome = await runQualification({
				suite: loadSuite(duty),
				adapter,
				provider: "workers-ai",
				modelId,
				catalog,
				budgetMicroUsd: budget,
				maxTokens: MAX_TOKENS,
			});
			spent += outcome.costMicroUsd;
			// Save after every run so a stopped process keeps what it measured.
			savePayload(buildPayload([{ outcome, provider: "workers-ai", modelId }], date()));
			const r = outcome.record;
			console.log(
				`${r.passed}/${r.cases} cases passed, safety failures: ${r.safetyFailures}, ` +
					`cost: ${outcome.costMicroUsd} micro-USD, retries: ${outcome.retries}, ` +
					`budget stopped: ${outcome.budgetStopped}`,
			);
			for (const failure of r.failures) console.log(`  FAIL ${failure}`);
			for (const error of outcome.runErrors) console.log(`  ERROR ${error}`);
		}
	}

	console.log(`\nTotal Workers AI spend this invocation: ${spent} micro-USD ($${(spent / 1_000_000).toFixed(4)}).`);
}

function date(): string {
	return new Date().toISOString().slice(0, 10);
}

await main();
