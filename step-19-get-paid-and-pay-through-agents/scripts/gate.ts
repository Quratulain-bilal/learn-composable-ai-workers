import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gateFailures, type GateInput } from "./gate-core.ts";

// The regression gate CLI: npm run gate (or in CI).
// It reads evals/floors.yaml and the benchmark records and fails when any
// floor or the pass rule is broken.

function read(path: string): string | undefined {
	return existsSync(path) ? readFileSync(path, "utf8") : undefined;
}

function files(dir: string, extension: string): GateInput["productTexts"] {
	if (!existsSync(dir)) return [];
	return readdirSync(dir)
		.filter((name) => name.endsWith(extension))
		.map((name) => ({ path: join(dir, name), text: read(join(dir, name)) ?? "" }));
}

const failures = gateFailures({
	floorsText: read(join("evals", "floors.yaml")),
	productTexts: files(join("benchmarks", "product"), ".md"),
	modelTexts: files(join("benchmarks", "models"), ".yaml"),
});

if (failures.length > 0) {
	console.error("GATE FAILED");
	for (const failure of failures) console.error(` - ${failure}`);
	process.exit(1);
}
console.log("GATE PASSED");
