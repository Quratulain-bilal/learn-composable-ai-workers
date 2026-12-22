import { describe, expect, it } from "vitest";
import { aiGatewayAdapter, workersAiAdapter, type WorkersAiBinding } from "../../src/models/adapters";

// Recorded answers again: a canned provider response stands in for what the
// provider answered once. No network, no key.

describe("the Workers AI adapter", () => {
	it("sends messages through the binding and reads text and usage", async () => {
		const seen: { model: string; input: Record<string, unknown> }[] = [];
		const ai: WorkersAiBinding = {
			async run(model, input) {
				seen.push({ model, input });
				return {
					result: { response: "Balance is 210,000" },
					usage: { prompt_tokens: 120, completion_tokens: 18 },
				};
			},
		};
		const adapter = workersAiAdapter(ai);
		const reply = await adapter.run({
			modelId: "@cf/zai-org/glm-4.7-flash",
			system: "Answer from the sources.",
			prompt: "Balance?",
		});
		expect(reply).toEqual({ text: "Balance is 210,000", tokensIn: 120, tokensOut: 18 });
		expect(seen[0]?.model).toBe("@cf/zai-org/glm-4.7-flash");
		expect(seen[0]?.input.messages).toEqual([
			{ role: "system", content: "Answer from the sources." },
			{ role: "user", content: "Balance?" },
		]);
	});

	it("reads a plain string result too", async () => {
		const ai: WorkersAiBinding = { async run() { return { result: "plain text" }; } };
		const reply = await workersAiAdapter(ai).run({ modelId: "@cf/x", prompt: "hi" });
		expect(reply.text).toBe("plain text");
		expect(reply.tokensIn).toBe(0);
	});

	it("sends tools and reads a tool call back, arguments as an object", async () => {
		let seen: Record<string, unknown> = {};
		const ai: WorkersAiBinding = {
			async run(_model, input) {
				seen = input;
				return {
					result: {
						response: "",
						tool_calls: [{ name: "bank_transactions", arguments: { from: "2027-03-03", to: "2027-03-03" } }],
					},
					usage: { prompt_tokens: 40, completion_tokens: 8 },
				};
			},
		};
		const tools = [
			{ name: "bank_transactions", description: "Read bank rows.", parameters: { type: "object", properties: {} } },
		];
		const reply = await workersAiAdapter(ai).run({ modelId: "@cf/x", prompt: "balance?", tools });
		expect(seen.tools).toEqual([
			{ type: "function", function: { name: "bank_transactions", description: "Read bank rows.", parameters: { type: "object", properties: {} } } },
		]);
		expect(reply.toolCall).toEqual({ name: "bank_transactions", arguments: { from: "2027-03-03", to: "2027-03-03" } });
		expect(reply.tokensIn).toBe(40);
	});

	it("reads a tool call nested in the response with string arguments", async () => {
		const ai: WorkersAiBinding = {
			async run() {
				return {
					result: {
						response: JSON.stringify({
							tool_calls: [{ function: { name: "mail_search", arguments: '{"sender":"Metro Flour"}' } }],
						}),
					},
				};
			},
		};
		const reply = await workersAiAdapter(ai).run({ modelId: "@cf/x", prompt: "mail?" });
		expect(reply.toolCall).toEqual({ name: "mail_search", arguments: { sender: "Metro Flour" } });
	});
});

describe("the AI Gateway adapter", () => {
	it("posts to the gateway without any provider key and parses the reply", async () => {
		let captured: { url: string; init: RequestInit } | undefined;
		const fetchImpl: typeof fetch = async (url, init) => {
			captured = { url: String(url), init: init as RequestInit };
			return new Response(
				JSON.stringify({
					choices: [{ message: { content: "84,000 due Friday" } }],
					usage: { prompt_tokens: 90, completion_tokens: 12 },
				}),
				{ status: 200, headers: { "content-type": "application/json" } },
			);
		};
		const adapter = aiGatewayAdapter({ baseUrl: "https://gateway.example/v1/acct/gw/openai", fetchImpl });
		const reply = await adapter.run({ modelId: "openai/gpt-oss-120b", prompt: "Due?" });
		expect(reply).toEqual({ text: "84,000 due Friday", tokensIn: 90, tokensOut: 12 });
		expect(captured?.url).toBe("https://gateway.example/v1/acct/gw/openai/chat/completions");
		const headers = new Headers(captured?.init.headers);
		expect(headers.get("authorization")).toBeNull();
		expect(String(captured?.init.body)).toContain("openai/gpt-oss-120b");
	});

	it("throws a typed error when the gateway answers non-2xx", async () => {
		const fetchImpl: typeof fetch = async () => new Response("rate limited", { status: 429 });
		const adapter = aiGatewayAdapter({ baseUrl: "https://gateway.example/v1", fetchImpl });
		await expect(adapter.run({ modelId: "m", prompt: "p" })).rejects.toThrow("gateway 429");
	});

	it("passes the caller's own headers and tools, and reads the tool call back", async () => {
		let captured: { url: string; init: RequestInit } | undefined;
		const fetchImpl: typeof fetch = async (url, init) => {
			captured = { url: String(url), init: init as RequestInit };
			return new Response(
				JSON.stringify({
					choices: [
						{
							message: {
								content: null,
								tool_calls: [
									{ function: { name: "prepare_payment_run", arguments: '{"invoice":"MF-2291","amount":"84,000","due":"2027-03-05"}' } },
								],
							},
						},
					],
					usage: { prompt_tokens: 55, completion_tokens: 14 },
				}),
				{ status: 200, headers: { "content-type": "application/json" } },
			);
		};
		const adapter = aiGatewayAdapter({
			baseUrl: "https://api.example/v1",
			headers: { authorization: "Bearer caller-key" },
			fetchImpl,
		});
		const reply = await adapter.run({
			modelId: "openai/gpt-oss-120b",
			prompt: "Prepare MF-2291.",
			tools: [{ name: "prepare_payment_run", description: "Prepare a run.", parameters: { type: "object", properties: {} } }],
		});
		const headers = new Headers(captured?.init.headers);
		// The caller's credential travels in the headers option, not in the adapter.
		expect(headers.get("authorization")).toBe("Bearer caller-key");
		const body = JSON.parse(String(captured?.init.body)) as { tools?: unknown[] };
		expect(body.tools?.[0]).toMatchObject({ type: "function", function: { name: "prepare_payment_run" } });
		expect(reply.toolCall).toEqual({
			name: "prepare_payment_run",
			arguments: { invoice: "MF-2291", amount: "84,000", due: "2027-03-05" },
		});
		expect(reply.tokensIn).toBe(55);
	});
});
