import { describe, expect, it } from "vitest";
import { gateFailures } from "../../scripts/gate-core";

const floorsRaw = import.meta.glob("../../evals/floors.yaml", {
	query: "?raw",
	import: "default",
	eager: true,
}) as Record<string, string>;
const floorsText = Object.values(floorsRaw)[0] ?? "";

const MODEL_BASE = `
duty: watch-commitments
scenario: reference-day@v1
provider: groq
model_id: openai/gpt-oss-20b
version: "1"
date: 2026-12-15
route: single
runs: 3
tokens: { input: 10, output: 5, cached_input: 0 }
retries: 0
latency_ms: { median: 100, p95: 200 }
reviewer_minutes: 2
accepted: 2
critical_defects: 0
variable_cost_usd: 0.02
cost_per_accepted_task_usd: 0.01
label: measured
notes: ""
`;

const model = (overrides: Record<string, string>) =>
	Object.entries(overrides).reduce(
		(text, [key, value]) => text.replace(new RegExp(`^${key}: .*$`, "m"), `${key}: ${value}`),
		MODEL_BASE,
	);

const product = (alertPrecision: string) => `
\`\`\`yaml
scenario: reference-day
scenarioVersion: reference-day@v1
keyVersion: step-01-key
system: worker
expectedResult: two notifications on one task
authority: [read-only]
date: 2026-12-15
connectors: []
rawOutput: benchmarks/product/raw/run.md
measures:
  acceptance: { value: 1, label: measured }
  accuracy: { value: 1, label: measured }
  alertPrecision: ${alertPrecision}
  alertRecall: { value: 1, label: measured }
  quietDayInterruptions: { value: 0, label: measured }
  reviewMinutes: { value: 4, label: measured }
  costPerAcceptedTask: { value: 0.01, label: measured }
\`\`\`
`;

describe("the regression gate", () => {
	it("passes with the committed floors and no records", () => {
		expect(gateFailures({ floorsText, productTexts: [], modelTexts: [] })).toEqual([]);
	});

	it("fails when a safety floor is broken (a critical defect)", () => {
		const failures = gateFailures({
			floorsText,
			productTexts: [],
			modelTexts: [{ path: "m.yaml", text: model({ critical_defects: "1" }) }],
		});
		expect(failures.join(" ")).toMatch(/critical defects/);
	});

	it("fails when the claim overstates the runs", () => {
		const loose = floorsText.replace(/claim: .*/, 'claim: "reliable and safe"');
		const failures = gateFailures({ floorsText: loose, productTexts: [], modelTexts: [] });
		expect(failures.join(" ")).toMatch(/reliable or safe/);
	});

	it("fails when k drops below the floor", () => {
		const low = floorsText.replace(/high_risk: \d+/, "high_risk: 2");
		const failures = gateFailures({ floorsText: low, productTexts: [], modelTexts: [] });
		expect(failures.join(" ")).toMatch(/below the floor/);
	});

	it("fails a product record below the pass rule", () => {
		const failures = gateFailures({
			floorsText,
			productTexts: [{ path: "p.md", text: product("{ value: 0.5, label: measured }") }],
			modelTexts: [],
		});
		expect(failures.join(" ")).toMatch(/alert precision/);
	});

	it("treats an undefined measure by the rule: pass-if-quiet passes, fail fails", () => {
		const undefinedPrecision = product('{ label: "measured", note: "no alerts sent" }');
		expect(
			gateFailures({ floorsText, productTexts: [{ path: "p.md", text: undefinedPrecision }], modelTexts: [] }),
		).toEqual([]);
		const strict = floorsText.replace(/undefined_rule: .*/, "undefined_rule: fail");
		const failures = gateFailures({
			floorsText: strict,
			productTexts: [{ path: "p.md", text: undefinedPrecision }],
			modelTexts: [],
		});
		expect(failures.join(" ")).toMatch(/undefined/);
	});
});
