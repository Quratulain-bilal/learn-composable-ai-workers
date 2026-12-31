import { defineConfig } from "vitest/config";

// The eval runner runs in node, not the Workers pool: it writes the baseline
// (evals/report.md, evals/results.json) and reads the golden cases from disk.
// The worker's own tests keep using the root vitest.config.ts.
export default defineConfig({
	test: {
		include: ["evals/**/*.eval.ts"],
		environment: "node",
		testTimeout: 120_000,
	},
});
