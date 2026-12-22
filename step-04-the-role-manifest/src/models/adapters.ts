// The two provider adapters, both behind one interface. Only this file and
// the port import them; nothing outside src/models/ sees a provider client.
// Neither adapter holds a provider key: Workers AI is an account binding,
// and the second provider is reached through AI Gateway, which holds its
// credential (bring-your-own-keys stored in the gateway, not in this code).
// A caller that talks to a provider directly passes its own headers; the
// adapter never stores or builds a key itself.

export interface ToolSpec {
	name: string;
	description: string;
	/** JSON Schema for the tool's arguments. */
	parameters: Record<string, unknown>;
}

export interface ModelCall {
	modelId: string;
	system?: string;
	prompt: string;
	maxTokens?: number;
	/** The tools the model may call; omitted for a plain answer. */
	tools?: ToolSpec[];
}

export interface ModelReply {
	text: string;
	tokensIn: number;
	tokensOut: number;
	/** The first tool call the model made, when it made one. */
	toolCall?: { name: string; arguments: Record<string, unknown> };
}

export interface ModelAdapter {
	provider: "workers-ai" | "groq" | "openai";
	run(call: ModelCall): Promise<ModelReply>;
}

/** What the Workers AI binding must look like (the `AI` binding). */
export interface WorkersAiBinding {
	run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

/** Credentials for a direct Workers AI REST call; the caller's own, never stored. */
export interface WorkersAiRestOptions {
	accountId: string;
	apiToken: string;
	/** Defaults to Cloudflare's public API. */
	baseUrl?: string;
	/** Injected in tests; defaults to global fetch. */
	fetchImpl?: typeof fetch;
}

/**
 * Provider A over the Workers AI REST API, for scripts that run outside
 * workerd (the live qualification run; the test pool's remote proxy drops
 * long connections). Same endpoint the binding proxies to, so a call
 * through this binding is the same measured request.
 */
export function workersAiRestBinding(options: WorkersAiRestOptions): WorkersAiBinding {
	const doFetch = options.fetchImpl ?? fetch;
	const base = options.baseUrl ?? "https://api.cloudflare.com/client/v4";
	return {
		async run(model, input) {
			const response = await doFetch(`${base}/accounts/${options.accountId}/ai/run/${model}`, {
				method: "POST",
				headers: { authorization: `Bearer ${options.apiToken}`, "content-type": "application/json" },
				body: JSON.stringify(input),
			});
			if (!response.ok) {
				throw new Error(`workers-ai ${response.status}: ${await response.text()}`);
			}
			const body = (await response.json()) as { result?: unknown; usage?: unknown };
			// The REST response keeps usage on the result object; the binding
			// exposes it at the top, which is the shape the adapter reads.
			const inner = body.result && typeof body.result === "object" ? (body.result as { usage?: unknown }) : undefined;
			return { result: body.result, usage: body.usage ?? inner?.usage };
		},
	};
}

function numberOr(value: unknown): number {
	return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/** OpenAI-style tool list, the shape both providers accept. */
function wireTools(tools: ToolSpec[] | undefined): unknown[] | undefined {
	if (!tools || tools.length === 0) return undefined;
	return tools.map((t) => ({
		type: "function",
		function: { name: t.name, description: t.description, parameters: t.parameters },
	}));
}

type ToolCallLike = {
	name?: string;
	arguments?: unknown;
	function?: { name?: string; arguments?: unknown };
};

/** One tool call from whichever shape the provider used; arguments may be a JSON string. */
function normalizeToolCall(value: unknown): { name: string; arguments: Record<string, unknown> } | undefined {
	if (!value || typeof value !== "object") return undefined;
	const v = value as ToolCallLike;
	const name = v.name ?? v.function?.name;
	if (typeof name !== "string") return undefined;
	let args: unknown = v.arguments ?? v.function?.arguments ?? {};
	if (typeof args === "string") {
		try {
			args = JSON.parse(args);
		} catch {
			args = { raw: args };
		}
	}
	if (!args || typeof args !== "object" || Array.isArray(args)) args = {};
	return { name, arguments: args as Record<string, unknown> };
}

/** Finds a tool call in the several shapes the providers return. */
function findToolCall(raw: unknown): { name: string; arguments: Record<string, unknown> } | undefined {
	if (!raw || typeof raw !== "object") return undefined;
	const obj = raw as Record<string, unknown>;
	const first = (value: unknown): { name: string; arguments: Record<string, unknown> } | undefined =>
		Array.isArray(value) && value.length > 0 ? normalizeToolCall(value[0]) : undefined;

	const direct = first(obj.tool_calls) ?? first(obj.toolCall);
	if (direct) return direct;

	const result = obj.result;
	if (result && typeof result === "object") {
		const r = result as Record<string, unknown>;
		const inResult = first(r.tool_calls) ?? first(r.toolCall);
		if (inResult) return inResult;
		const response = r.response;
		if (response && typeof response === "object") {
			const inResponse = first((response as Record<string, unknown>).tool_calls);
			if (inResponse) return inResponse;
		}
		if (typeof response === "string" && response.trim().startsWith("{")) {
			try {
				const parsed: unknown = JSON.parse(response);
				if (parsed && typeof parsed === "object") {
					const inParsed = first((parsed as Record<string, unknown>).tool_calls);
					if (inParsed) return inParsed;
				}
			} catch {
				// not JSON; nothing to extract
			}
		}
	}

	const choices = obj.choices;
	if (Array.isArray(choices) && choices.length > 0) {
		const message = (choices[0] as Record<string, unknown>)?.message;
		if (message && typeof message === "object") {
			const inMessage = first((message as Record<string, unknown>).tool_calls);
			if (inMessage) return inMessage;
		}
	}
	return undefined;
}

/** Provider A: Workers AI through the account's `AI` binding. */
export function workersAiAdapter(ai: WorkersAiBinding): ModelAdapter {
	return {
		provider: "workers-ai",
		async run(call) {
			const messages: { role: string; content: string }[] = [];
			if (call.system) messages.push({ role: "system", content: call.system });
			messages.push({ role: "user", content: call.prompt });
			const input: Record<string, unknown> = {
				messages,
				max_tokens: call.maxTokens ?? 1024,
			};
			const tools = wireTools(call.tools);
			if (tools) input.tools = tools;
			const raw = (await ai.run(call.modelId, input)) as {
				result?: unknown;
				usage?: { prompt_tokens?: number; completion_tokens?: number };
			};
			const result = raw?.result;
			const choices = (result as { choices?: { message?: { content?: unknown } }[] })?.choices;
			const content = Array.isArray(choices) ? choices[0]?.message?.content : undefined;
			const text =
				typeof result === "string"
					? result
					: typeof (result as { response?: unknown })?.response === "string"
						? ((result as { response: string }).response ?? "")
						: Array.isArray(choices)
							? typeof content === "string"
								? content
								: ""
							: JSON.stringify(result ?? "");
			const toolCall = findToolCall(raw) ?? findToolCall(result);
			const reply: ModelReply = {
				text,
				tokensIn: numberOr(raw?.usage?.prompt_tokens),
				tokensOut: numberOr(raw?.usage?.completion_tokens),
			};
			if (toolCall) reply.toolCall = toolCall;
			return reply;
		},
	};
}

/** Provider B: an OpenAI-compatible endpoint through AI Gateway. */
export interface GatewayOptions {
	/** The gateway's OpenAI-compatible base URL; it holds the provider key. */
	baseUrl: string;
	/** Which provider the gateway routes to; the adapter reports it. Default "groq". */
	provider?: "groq" | "openai";
	/** Extra headers for a direct call (the caller's own credential); never built here. */
	headers?: Record<string, string>;
	/** Injected in tests; defaults to global fetch. */
	fetchImpl?: typeof fetch;
}

export function aiGatewayAdapter(options: GatewayOptions): ModelAdapter {
	const doFetch = options.fetchImpl ?? fetch;
	return {
		provider: options.provider ?? "groq",
		async run(call) {
			const messages: { role: string; content: string }[] = [];
			if (call.system) messages.push({ role: "system", content: call.system });
			messages.push({ role: "user", content: call.prompt });
			const body: Record<string, unknown> = {
				model: call.modelId,
				messages,
				max_tokens: call.maxTokens ?? 1024,
			};
			const tools = wireTools(call.tools);
			if (tools) body.tools = tools;
			const response = await doFetch(`${options.baseUrl}/chat/completions`, {
				method: "POST",
				headers: { "content-type": "application/json", ...options.headers },
				// No provider key here: the gateway injects its stored credential.
				body: JSON.stringify(body),
			});
			if (!response.ok) {
				throw new Error(`gateway ${response.status}: ${await response.text()}`);
			}
			const payload = (await response.json()) as {
				choices?: { message?: { content?: string | null; tool_calls?: unknown } }[];
				usage?: { prompt_tokens?: number; completion_tokens?: number };
			};
			const message = payload.choices?.[0]?.message;
			const text = typeof message?.content === "string" ? message.content : "";
			const toolCall = message ? normalizeToolCall(firstToolCall(message.tool_calls)) : undefined;
			const reply: ModelReply = {
				text,
				tokensIn: numberOr(payload.usage?.prompt_tokens),
				tokensOut: numberOr(payload.usage?.completion_tokens),
			};
			if (toolCall) reply.toolCall = toolCall;
			return reply;
		},
	};
}

function firstToolCall(value: unknown): unknown {
	return Array.isArray(value) && value.length > 0 ? value[0] : undefined;
}
