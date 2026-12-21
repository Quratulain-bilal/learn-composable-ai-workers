import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { findViolations } from "../../scripts/check-architecture.ts";

// The architecture check as a test: it must fail on a model-client import
// outside src/models/, in every spelling, wherever the file lives.
// Fixtures live under /tmp — the only path the Workers test pool can write.
// The package names are variables so this file itself never trips the
// check it tests.

const PI_AI = "@earendil-works/pi-ai";
const OPENAI = "openai";
const GROQ = "groq-sdk";

function fixture(files: Record<string, string>): string {
	const root = mkdtempSync(join("/tmp/", "arch-check-"));
	for (const dir of ["src", "sources", "evals", "scripts", "test"]) {
		mkdirSync(join(root, dir), { recursive: true });
	}
	for (const [path, content] of Object.entries(files)) {
		const full = join(root, path);
		mkdirSync(join(full, ".."), { recursive: true });
		writeFileSync(full, content, "utf8");
	}
	return root;
}

const IMPORTS = [
	["a static import, double quotes", `import { createModels } from "${PI_AI}";`],
	["a static import, single quotes", `import { createModels } from '${PI_AI}';`],
	["a dynamic import", `const openai = await import("${OPENAI}");`],
	["a require", `const groq = require("${GROQ}");`],
] as const;

describe("the architecture check", () => {
	it.each(IMPORTS)("fails on %s outside src/models/", (_name, line) => {
		const root = fixture({ "src/duty/answer.ts": line });
		const hits = findViolations(root);
		expect(hits).toHaveLength(1);
		expect(hits[0]).toContain("src/duty/answer.ts");
	});

	it("fails on a model import in evals, scripts or test (the tightened scan)", () => {
		const root = fixture({
			"evals/run.ts": `import OpenAI from "${OPENAI}";`,
			"scripts/score.ts": `import { createModels } from "${PI_AI}";`,
			"test/model.test.ts": `import { groq } from "${GROQ}";`,
		});
		const hits = findViolations(root);
		expect(hits).toHaveLength(3);
		const all = hits.join("\n");
		expect(all).toContain("evals/run.ts");
		expect(all).toContain("scripts/score.ts");
		expect(all).toContain("test/model.test.ts");
	});

	it("passes when the only model import is inside src/models/", () => {
		const root = fixture({
			"src/models/index.ts": `import { createModels } from "${PI_AI}";`,
			"src/duty/answer.ts": 'import { z } from "zod";',
		});
		expect(findViolations(root)).toEqual([]);
	});

	it("ignores dependencies and build output", () => {
		const root = fixture({
			"node_modules/pkg/index.ts": `import OpenAI from "${OPENAI}";`,
			"dist/bundle.ts": `import OpenAI from "${OPENAI}";`,
			"src/duty/answer.ts": 'import { z } from "zod";',
		});
		expect(findViolations(root)).toEqual([]);
	});
});
