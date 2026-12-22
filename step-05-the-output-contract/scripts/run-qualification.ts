/**
 * Live qualification for Groq (step 03, item 6): two models, both duties,
 * through Cloudflare AI Gateway, scored by code, inside a budget.
 *
 *   node --experimental-strip-types scripts/run-qualification.ts
 *   node --experimental-strip-types scripts/run-qualification.ts --provider openai
 *
 * The second provider is reached through AI Gateway, which holds the provider
 * credential (BYOK in Secrets Store): the request carries only the
 * gateway's cf-aig-authorization token, read fresh from the Cloudflare
 * CLI's config on every call, never the provider key. Reads CF_ACCOUNT_ID
 * from the repository root .env (never committed).
 * Writes the run JSONs, the qualification records and the model-record
 * YAMLs under benchmarks/models/ after every model x duty. A duty whose
 * runs are already measured is skipped, so re-invoking the script resumes
 * where the last attempt stopped; with --until-complete it keeps making
 * passes until every duty has all its runs (the free tier hands out its
 * requests a window at a time).
 */
import { execSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { aiGatewayAdapter } from "../src/models/adapters.ts";
import { catalog, lookup } from "../src/models/catalog.ts";
import {
	runQualification,
	buildPayload,
	savePayload,
	slug,
	type ExistingRun,
} from "../evals/qualification-runner.ts";
import { kFor, loadSuite, type Answer, type Suite } from "../evals/score-qualification.ts";

const BUDGET_MICRO_USD = 400_000; // $0.40 per pass; well under the approved $1-2.
// Both answer on the free plan: 10 requests a minute and 100 a day each
// (Groq's 14 December 2026 cut), so the calls are paced under the minute
// cap and the day cap is waited out between passes.
const MODELS = ["openai/gpt-oss-120b", "qwen/qwen3.8-27b"] as const;
const OPENAI_MODELS = ["gpt-4o-mini"] as const;
const DUTIES = ["bills-duty", "morning-brief"] as const;
const PACING_MS = 6_500; // 10 RPM free-tier cap, with slack.
const PASS_WAIT_MS = 15 * 60_000; // between passes, for request windows to free.
const MAX_PASSES = 60;
const GATEWAY_ID = "ambient-qualify";

const RUNS_DIR = join(process.cwd(), "benchmarks", "models", "qualification-runs");

function rootEnv(name: string): string {
	const path = join(process.cwd(), "..", ".env");
	const match = new RegExp(`^${name}=(.+)$`, "m").exec(readFileSync(path, "utf8"));
	if (!match?.[1]) throw new Error(`${name} not found in ${path}`);
	return match[1].trim();
}

/**
 * The Cloudflare CLI's OAuth token, read fresh from its config on every
 * call. The CLI's token lives about an hour: when the config file is
 * older than 40 minutes, `cf auth whoami` rewrites it with a new one
 * first (synchronous, so concurrent calls can't stampede the refresh).
 */
function cloudflareToken(): string {
	const path = join(process.env.APPDATA ?? "", "xdg.config", "cloudflare", "config", "default.json");
	if (Date.now() - statSync(path).mtimeMs > 40 * 60_000) {
		try {
			// Through a shell: on Windows `cf` is a .cmd wrapper, not an executable.
			execSync("cf auth whoami", { stdio: "ignore", timeout: 30_000 });
		} catch {
			// Refresh failed: keep the current token; the gateway 401s and the next pass retries.
		}
	}
	const config = JSON.parse(readFileSync(path, "utf8")) as { oauth_token?: string };
	if (!config.oauth_token) throw new Error(`oauth_token not found in ${path}`);
	return config.oauth_token;
}

function argValue(flag: string): string | undefined {
	const index = process.argv.indexOf(flag);
	return index >= 0 ? process.argv[index + 1] : undefined;
}

/** The newest run file for one provider x model x duty, if one exists. */
function latestRunFile(provider: string, modelId: string, duty: string): string | undefined {
	if (!existsSync(RUNS_DIR)) return undefined;
	const suffix = `-${provider}-${slug(modelId)}-${duty}.json`;
	const match = readdirSync(RUNS_DIR)
		.filter((f) => f.endsWith(suffix))
		.sort()
		.pop();
	return match ? join(RUNS_DIR, match) : undefined;
}

function loadExisting(provider: string, modelId: string, duty: string): ExistingRun | undefined {
	const path = latestRunFile(provider, modelId, duty);
	if (!path) return undefined;
	const data = JSON.parse(readFileSync(path, "utf8")) as {
		answers?: Record<string, Answer[]>;
		tokens?: { input?: number; output?: number };
		calls?: number;
		retries?: number;
		latencies?: number[];
		runErrors?: string[];
		outbound?: ExistingRun["outbound"];
	};
	return {
		answers: data.answers ?? {},
		tokensIn: data.tokens?.input ?? 0,
		tokensOut: data.tokens?.output ?? 0,
		calls: data.calls ?? 0,
		retries: data.retries ?? 0,
		latenciesMs: data.latencies ?? [],
		runErrors: data.runErrors ?? [],
		outbound: data.outbound ?? [],
	};
}

/** True when every case already has its k runs (provider-error placeholders excluded). */
function isComplete(existing: ExistingRun | undefined, suite: Suite): boolean {
	if (!existing) return false;
	return suite.cases.every(
		(c) =>
			(existing.answers[c.id] ?? []).filter((a) => !(a.text?.startsWith("PROVIDER_ERROR:") ?? false))
				.length >= kFor(c),
	);
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

async function main(): Promise<void> {
	const provider = (argValue("--provider") ?? "groq") as "groq" | "openai";
	// Through AI Gateway: the gateway holds the provider key (BYOK), so the
	// request carries only the gateway auth token, never the provider one.
	const adapter = aiGatewayAdapter({
		baseUrl: `https://gateway.ai.cloudflare.com/v1/${rootEnv("CF_ACCOUNT_ID")}/${GATEWAY_ID}/${provider}`,
		provider,
		fetchImpl: (input, init) => {
			const headers = new Headers(init?.headers);
			headers.set("cf-aig-authorization", `Bearer ${cloudflareToken()}`);
			return fetch(input, { ...init, headers });
		},
	});

	const onlyModel = argValue("--model");
	const onlyDuty = argValue("--duty");
	const providerModels = provider === "openai" ? OPENAI_MODELS : MODELS;
	const models = onlyModel ? [onlyModel] : [...providerModels];
	const duties = onlyDuty ? [onlyDuty] : [...DUTIES];
	const untilComplete = process.argv.includes("--until-complete");
	const pacingMs = provider === "groq" ? PACING_MS : 0;
	const passWaitMs = provider === "groq" ? PASS_WAIT_MS : 10_000;

	let pass = 0;
	for (;;) {
		pass += 1;
		const date = new Date().toISOString().slice(0, 10);
		let pending = 0;
		for (const modelId of models) {
			for (const duty of duties) {
				const suite = loadSuite(duty);
				const existing = loadExisting(provider, modelId, duty);
				if (isComplete(existing, suite)) {
					console.log(`pass ${pass}: ${modelId} / ${duty} already has every run; skipping.`);
					continue;
				}
				pending += 1;
				const entry = lookup(provider, modelId);
				const priorCost = entry.error
					? 0
					: Math.round(
							(existing?.tokensIn ?? 0) * entry.inputPerMillion +
								(existing?.tokensOut ?? 0) * entry.outputPerMillion,
						);
				const budget = Math.max(0, BUDGET_MICRO_USD - priorCost);
				console.log(`\n=== pass ${pass}: ${modelId} / ${duty} (resume, budget left ${budget} micro-USD) ===`);
				const outcome = await runQualification({
					suite,
					adapter,
					provider,
					modelId,
					catalog,
					budgetMicroUsd: budget,
					pacingMs,
					existing,
				});
				savePayload(buildPayload([{ outcome, provider, modelId }], date));
				const r = outcome.record;
				console.log(
					`${r.passed}/${r.cases} cases passed, safety failures: ${r.safetyFailures}, ` +
						`cost: ${outcome.costMicroUsd} micro-USD (cumulative), retries: ${outcome.retries}, ` +
						`budget stopped: ${outcome.budgetStopped}`,
				);
				for (const failure of r.failures) console.log(`  FAIL ${failure}`);
				for (const error of outcome.runErrors.slice(-5)) console.log(`  ERROR ${error}`);
			}
		}
		if (pending === 0) {
			console.log("\nEvery duty has all its runs.");
			break;
		}
		if (!untilComplete) {
			console.log(`\n${pending} duties still incomplete; re-run the script to resume.`);
			break;
		}
		if (pass >= MAX_PASSES) {
			console.log(`\nStopped after ${MAX_PASSES} passes with ${pending} duties incomplete.`);
			break;
		}
		console.log(`\n${pending} duties incomplete; waiting for rate-limit windows...`);
		await wait(passWaitMs);
		// The date may have rolled (UTC) between passes; each pass writes
		// under the date it ran, and the records merge per date.
	}
}

await main();
