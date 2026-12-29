import { describe, expect, it } from "vitest";
import { z } from "zod";
import { catalog } from "../../src/models/catalog";
import { MemoryOutboundLog } from "../../src/models/outbound-log";
import { createPort, type PortDeps } from "../../src/models/port";
import type { ModelAdapter, ModelReply } from "../../src/models/adapters";
import type { QualificationRecord } from "../../src/models/qualify";

// The port's tests run from recorded answers: a canned reply stands in for
// what a model actually answered once. No model, no key, in any test.

const pass: QualificationRecord = {
	duty: "bills-duty",
	provider: "groq",
	modelId: "openai/gpt-oss-120b",
	k: 3,
	runs: 3,
	cases: 22,
	passed: 22,
	safetyFailures: 0,
	date: "2026-12-15",
	label: "measured",
	failures: [],
};

function recorded(getReply: () => ModelReply): ModelAdapter & { calls: number; getReply: () => ModelReply } {
	const adapter = {
		provider: "groq" as const,
		calls: 0,
		getReply,
		async run(): Promise<ModelReply> {
			adapter.calls += 1;
			return adapter.getReply();
		},
	};
	return adapter;
}

function makePort(overrides: Partial<PortDeps> = {}) {
	const log = new MemoryOutboundLog();
	const adapter = recorded(() => ({ text: "", tokensIn: 1000, tokensOut: 200 }));
	const deps: PortDeps = {
		adapters: { "workers-ai": adapter, groq: adapter },
		log,
		catalog,
		records: [pass],
		timeoutMs: 50,
		...overrides,
	};
	return { port: createPort(deps), log, adapter, deps };
}

const request = (schema: z.ZodType) => ({
	tenant: "org:sunrise-bakery",
	duty: "bills-duty" as const,
	requestId: "req-1",
	provider: "groq" as const,
	modelId: "openai/gpt-oss-120b",
	call: { system: "You answer from the sources.", prompt: "What is due?" },
	schema,
});

describe("the model port", () => {
	it("returns a result that passed its schema, with cost from the dated catalog", async () => {
		const { port, log, adapter } = makePort();
		adapter.getReply = () => ({ text: "84,000 due Friday", tokensIn: 1000, tokensOut: 200 });
		const result = await port(request(z.string().min(1)));
		expect(result.ok).toBe(true);
		if (result.ok) {
			expect(result.value).toBe("84,000 due Friday");
			// 1000 * $0.33 + 200 * $0.71 = 472 micro-USD
			expect(result.costMicroUsd).toBe("472");
		}
		expect(adapter.calls).toBe(1);
		const row = log.get("req-1");
		expect(row?.status).toBe("completed");
		expect(row?.tokensIn).toBe(1000);
		expect(row?.tenant).toBe("org:sunrise-bakery");
		expect(row?.costMicroUsd).toBe("472");
	});

	it("opens the row before the request leaves and completes it after", async () => {
		const { port, log } = makePort();
		await port(request(z.string().min(1)));
		expect(log.history.map((r) => r.status)).toEqual(["sent", "completed"]);
		expect(log.history[0]?.finishedAt).toBeUndefined();
		expect(log.history[1]?.finishedAt).toBeDefined();
	});

	it("rejects an answer that fails its schema with a typed refusal", async () => {
		const { port, log, adapter } = makePort();
		adapter.getReply = () => ({ text: "not a date", tokensIn: 10, tokensOut: 5 });
		const result = await port(request(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)));
		expect(result).toMatchObject({ ok: false, code: "schema" });
		// The request did leave and the provider did answer: the log shows it.
		expect(log.get("req-1")?.status).toBe("completed");
		expect(log.get("req-1")?.tokensIn).toBe(10);
	});

	it("refuses a route whose model is not qualified, sending zero bytes", async () => {
		const { port, log, adapter } = makePort({ records: [] });
		const result = await port(request(z.string().min(1)));
		expect(result).toMatchObject({ ok: false, code: "unqualified" });
		expect(adapter.calls).toBe(0);
		const row = log.get("req-1");
		expect(row?.status).toBe("unqualified");
		expect(row?.tokensIn).toBe(0);
		expect(row?.costMicroUsd).toBe("0");
	});

	it("leaves a row when the call times out", async () => {
		const hang: ModelAdapter = {
			provider: "groq",
			run: () => new Promise(() => {}),
		};
		const { port, log } = makePort({
			adapters: { "workers-ai": hang, groq: hang },
			timeoutMs: 10,
		});
		const result = await port(request(z.string().min(1)));
		expect(result).toMatchObject({ ok: false, code: "timeout" });
		const row = log.get("req-1");
		expect(row?.status).toBe("timeout");
		expect(row?.finishedAt).toBeDefined();
		expect(log.history.map((r) => r.status)).toEqual(["sent", "timeout"]);
	});

	it("returns a typed refusal when the provider errors, and logs it", async () => {
		const boom: ModelAdapter = {
			provider: "groq",
			run: async () => {
				throw new Error("gateway 429: rate limited");
			},
		};
		const { port, log } = makePort({ adapters: { "workers-ai": boom, groq: boom } });
		const result = await port(request(z.string().min(1)));
		expect(result).toMatchObject({ ok: false, code: "provider", message: expect.stringContaining("429") });
		expect(log.get("req-1")?.status).toBe("error");
	});
});
