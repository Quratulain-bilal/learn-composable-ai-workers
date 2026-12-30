import { createModels } from "@earendil-works/pi-ai";
import { groqProvider } from "@earendil-works/pi-ai/providers/groq";
import type { Models } from "./index";
import type { OutboundLog } from "./outbound-log";

// The port's completion API for scripts (the eval harnesses). Every call
// still opens a row in the outbound request log and completes it, so an
// eval run proves what left for the provider. This is the only place
// outside index.ts that builds a pi-ai model client.

export type CompleteMessage = Awaited<ReturnType<Models["complete"]>>;
export type CompleteContext = Parameters<Models["complete"]>[1];

export interface CompleterOptions {
	apiKey?: string;
	/** AI Gateway holds the credential; these only point at it. */
	gatewayBaseUrl?: string;
	gatewayAuthToken?: string;
	log?: OutboundLog;
	tenant?: string;
	duty?: string;
}

export interface Completer {
	hasModel(modelId: string): boolean;
	complete(modelId: string, context: CompleteContext): Promise<CompleteMessage>;
}

function apiKeyStore(key: string) {
	const credential = { type: "api_key", key };
	return {
		read: async (providerId: string) => (providerId === "groq" ? credential : undefined),
		list: async () => [{ providerId: "groq", type: "api_key" }],
		modify: async (providerId: string, fn: (current: unknown) => unknown) =>
			fn(providerId === "groq" ? credential : undefined),
		delete: async () => {},
	};
}

export function createCompleter(options: CompleterOptions = {}): Completer {
	const models = options.apiKey
		? createModels({ credentials: apiKeyStore(options.apiKey) as never })
		: createModels();
	const groq = groqProvider();
	// All calls go through AI Gateway when its base URL is set.
	models.setProvider({
		...groq,
		...(options.gatewayBaseUrl ? { baseUrl: options.gatewayBaseUrl } : {}),
		...(options.gatewayBaseUrl && options.gatewayAuthToken
			? {
					headers: {
						...(groq.headers ?? {}),
						"cf-aig-authorization": `Bearer ${options.gatewayAuthToken}`,
					},
				}
			: {}),
	} as ReturnType<typeof groqProvider>);

	const log = options.log;
	const tenant = options.tenant ?? "eval";
	const duty = options.duty ?? "eval";

	return {
		hasModel(modelId: string): boolean {
			return Boolean(models.getModel("groq", modelId));
		},

		async complete(modelId: string, context: CompleteContext): Promise<CompleteMessage> {
			const model = models.getModel("groq", modelId);
			if (!model) throw new Error(`model not found in the Groq catalog: ${modelId}`);

			const requestId = crypto.randomUUID();
			const startedAt = new Date().toISOString();
			// Open the row before the request leaves.
			await log?.write({
				requestId,
				tenant,
				duty,
				provider: "groq",
				modelId,
				status: "sent",
				tokensIn: 0,
				tokensOut: 0,
				costMicroUsd: "0",
				startedAt,
			});

			try {
				const message = await models.complete(model as never, context as never);
				const tokensIn = message.usage?.input ?? 0;
				const tokensOut = message.usage?.output ?? 0;
				// pi-ai reports cost in dollars; the log stores integer micro-USD.
				const costMicroUsd = String(Math.round((message.usage?.cost?.total ?? 0) * 1_000_000));
				const failed = message.stopReason === "error";
				await log?.write({
					requestId,
					tenant,
					duty,
					provider: "groq",
					modelId,
					status: failed ? "error" : "completed",
					tokensIn,
					tokensOut,
					costMicroUsd,
					startedAt,
					finishedAt: new Date().toISOString(),
					...(failed
						? { error: String((message as { errorMessage?: string }).errorMessage ?? "model error") }
						: {}),
				});
				return message;
			} catch (error) {
				await log?.write({
					requestId,
					tenant,
					duty,
					provider: "groq",
					modelId,
					status: "error",
					tokensIn: 0,
					tokensOut: 0,
					costMicroUsd: "0",
					startedAt,
					finishedAt: new Date().toISOString(),
					error: String(error),
				});
				throw error;
			}
		},
	};
}
