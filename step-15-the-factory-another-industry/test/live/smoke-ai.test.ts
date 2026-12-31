import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { workersAiAdapter, type WorkersAiBinding } from "../../src/models/adapters";

// One-call smoke check for the AI binding, used while bringing up the
// live qualification run: does a single call through the binding answer?

const live = (env as { LIVE?: string }).LIVE === "1";

describe.skipIf(!live)("AI binding smoke", () => {
	it("answers one call through the binding", async () => {
		const ai = (env as unknown as { AI?: WorkersAiBinding }).AI;
		expect(ai, "the AI binding is missing from wrangler.jsonc").toBeTruthy();
		const adapter = workersAiAdapter(ai as WorkersAiBinding);
		const t0 = Date.now();
		const reply = await adapter.run({
			modelId: "@cf/zai-org/glm-4.7-flash",
			system: "Answer with one word.",
			prompt: "Say ok.",
			maxTokens: 200,
		});
		console.log(`SMOKE_OK ${Date.now() - t0}ms text=${JSON.stringify(reply.text).slice(0, 80)}`);
		expect(reply.text.length).toBeGreaterThan(0);
	}, 120_000);
});
