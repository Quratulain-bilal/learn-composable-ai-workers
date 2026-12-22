/**
 * Step 1: the architecture check.
 *
 * Two rails, reported side by side so the counts can be matched against
 * INVENTORY.md:
 *
 *   A. runtime imports - anything outside src/runtime/ that imports a runtime
 *      or harness package (the list comes from AGENTS.md, rail 2).
 *   B. model calls - anything outside src/models/ that imports a model client,
 *      names a model provider's host, or calls the Workers AI binding.
 *
 * `src/models/` is exempt from both: it is the model port, and step 12 is
 * what holds it to a contract. Section C prints those imports separately so
 * nothing is hidden.
 *
 * At step 1 the worker is not split yet, so this script REPORTS and exits 0.
 * From step 12 pass `--fail` and it exits 1 on any crossing.
 *
 * The logic lives in .ts because the tests call findViolations directly (a
 * test cannot spawn a shell); scripts/check-architecture.sh is the wrapper CI
 * and you run.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SKIP_DIRS = new Set([
	"node_modules",
	".wrangler",
	".cloudflare",
	".git",
	"dist",
	"traces",
	"coverage",
]);
const EXTENSION = /\.(ts|mts|tsx)$/;

/** Rail 2, first half: runtime and harness packages. */
const RUNTIME_PACKAGES = [
	"@anthropic-ai/claude-agent-sdk",
	"@earendil-works/pi-durable",
	"@earendil-works/pi-ai",
	"@earendil-works/pi-schema",
	"@openai/agents-openai",
	"@openai/agents",
	"agents",
];

/** Rail 2, second half: model clients (imported, not called). */
const MODEL_CLIENTS = [
	"@earendil-works/pi-ai",
	"@anthropic-ai/claude-agent-sdk",
	"@anthropic-ai/sdk",
	"@openai/agents-openai",
	"groq-sdk",
	"openai",
];

/** A direct request to a model provider. */
const DIRECT_HOST =
	/api\.groq\.com|api\.openai\.com|api\.anthropic\.com|generativelanguage\.googleapis\.com/;

/** The Workers AI binding called by model id (a "@cf/" model id). */
const BINDING_MODEL_CALL = /(?:\bAI\b|\bai\b)\s*\.\s*run\s*\(|\.run\s*\(\s*"@cf\//;

/** This file, so its own examples are never counted as a crossing. */
const SELF = "check-architecture.ts";

function escapeRegExp(s: string): string {
	return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const RUNTIME_RE = new RegExp(
	`(?:from|import\\(|require\\()\\s*["'](${RUNTIME_PACKAGES.map(escapeRegExp).join("|")})(?:[/"'])`,
);
const MODEL_RE = new RegExp(
	`(?:from|import\\(|require\\()\\s*["'](${MODEL_CLIENTS.map(escapeRegExp).join("|")})(?:[/"'])`,
);

function walk(dir: string, out: string[]): void {
	let entries;
	try {
		entries = readdirSync(dir, { withFileTypes: true });
	} catch {
		return;
	}
	for (const entry of entries) {
		if (entry.isDirectory()) {
			if (!SKIP_DIRS.has(entry.name)) walk(join(dir, entry.name), out);
		} else if (EXTENSION.test(entry.name)) {
			out.push(join(dir, entry.name));
		}
	}
}

function inModels(path: string): boolean {
	return /[\\/]src[\\/]models[\\/]/.test(path);
}

/**
 * Every crossing of the two rails, as `path:line:source`, one entry per line
 * even when a line trips both rails (it is one import, not two).
 */
export function findViolations(root: string): string[] {
	const files: string[] = [];
	walk(root, files);
	const hits: string[] = [];
	for (const path of files) {
		if (path.endsWith(SELF)) continue;
		const label = relative(root, path).replace(/\\/g, "/");
		const lines = readFileSync(path, "utf8").split("\n");
		lines.forEach((source, index) => {
			const line = index + 1;
			if (RUNTIME_RE.test(source)) {
				// src/models/ is the model port: its own harness imports are
				// reported by section C, not counted as a crossing here.
				if (!inModels(path)) hits.push(`${label}:${line}:${source.trim()}`);
				return;
			}
			if (inModels(path)) return;
			if (MODEL_RE.test(source) || DIRECT_HOST.test(source) || BINDING_MODEL_CALL.test(source)) {
				hits.push(`${label}:${line}:${source.trim()}`);
			}
		});
	}
	return hits;
}

/**
 * Section C: runtime packages imported by the model port itself. Not a
 * crossing at step 1 (step 12 puts the model port behind a contract), but
 * printed so the inventory can account for every one of them.
 */
export function findModelPortRuntimeImports(root: string): string[] {
	const files: string[] = [];
	walk(root, files);
	const hits: string[] = [];
	for (const path of files) {
		if (path.endsWith(SELF) || !inModels(path)) continue;
		const label = relative(root, path).replace(/\\/g, "/");
		const lines = readFileSync(path, "utf8").split("\n");
		lines.forEach((source, index) => {
			if (RUNTIME_RE.test(source)) hits.push(`${label}:${index + 1}:${source.trim()}`);
		});
	}
	return hits;
}

/**
 * Section D: state that governs, kept in a runtime's own storage (rule 3), as
 * far as a script can see it. A Durable Object storing a pending wait or an
 * approval snapshot is the leak; a cache is not - which is why this reports and
 * a person decides.
 */
export function findGoverningState(root: string): string[] {
	const files: string[] = [];
	walk(root, files);
	const hits: string[] = [];
	for (const path of files) {
		if (path.endsWith(SELF)) continue;
		const label = relative(root, path).replace(/\\/g, "/");
		const lines = readFileSync(path, "utf8").split("\n");
		lines.forEach((source, index) => {
			const m = /ctx\.storage\.(put|get|delete|setAlarm|deleteAlarm)\s*\(\s*(?:"([^"]+)"|\{)/.exec(source);
			if (m) hits.push(`${label}:${index + 1}:${m[2] ?? "(bindings object)"} (${m[1]})`);
		});
	}
	return hits;
}

function main(): void {
	const root =
		process.argv[2] ?? process.env.ARCH_ROOT ?? dirname(dirname(fileURLToPath(import.meta.url)));
	const fail = process.argv.includes("--fail");
	const crossings = findViolations(root);
	const modelPort = findModelPortRuntimeImports(root);
	const runtime = crossings.filter((c) => RUNTIME_RE.test(c.split(":").slice(2).join(":")));
	const model = crossings.filter((c) => !runtime.includes(c));
	const governing = findGoverningState(root);

	console.log(`architecture check: ${root}`);
	console.log("");
	console.log(`A. runtime imports outside src/runtime/: ${runtime.length}`);
	for (const hit of runtime) console.log(`   ${hit}`);
	console.log("");
	console.log(`B. model calls outside src/models/: ${model.length}`);
	for (const hit of model) console.log(`   ${hit}`);
	console.log("");
	console.log(`C. runtime imports inside src/models/ (exempt at step 1): ${modelPort.length}`);
	for (const hit of modelPort) console.log(`   ${hit}`);
	console.log("");
	console.log(`D. governing state in a runtime's own storage (rule 3, reported): ${governing.length}`);
	for (const hit of governing) console.log(`   ${hit}`);
	console.log("");
	const total = crossings.length;
	console.log(
		fail
			? total > 0
				? `FAIL: ${total} crossing(s) of the boundary (the step 12 rule).`
				: "PASS: no boundary crossings."
			: `REPORT ONLY: ${total} crossing(s). This step reports; step 12 fails on them.`,
	);
	// Step 1 reports and exits 0 so CI stays green while the worker is unsplit.
	if (fail && total > 0) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
