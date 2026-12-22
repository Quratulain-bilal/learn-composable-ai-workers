import type { z } from "zod";
import type { CatalogEntry } from "./catalog";
import type { ModelAdapter, ModelCall } from "./adapters";
import type { OutboundLog } from "./outbound-log";
import { isQualified, routeRefusal, type Route } from "./qualify";

// The model port: the only code that talks to a model. The rest of the
// worker calls run() with a duty, a tenant and a request; it returns a
// result that passed its Zod schema, or a typed refusal. Every call opens
// a row in the outbound request log before the request leaves and completes
// it when it returns (or times out), so a crash still leaves a trace.

export type RefusalCode = "unqualified" | "timeout" | "provider" | "schema";

export interface PortRefusal {
	ok: false;
	code: RefusalCode;
	message: string;
}

export interface PortSuccess<T> {
	ok: true;
	value: T;
	tokensIn: number;
	tokensOut: number;
	costMicroUsd: string;
}

export type PortResult<T> = PortSuccess<T> | PortRefusal;

export interface PortRequest {
	tenant: string;
	duty: Route["duty"];
	requestId: string;
	provider: Route["provider"];
	modelId: string;
	call: Omit<ModelCall, "modelId">;
	/** The result must parse, or the port refuses with code "schema". */
	schema: z.ZodType;
}

export interface PortDeps {
	/** An adapter per provider the deployment can reach; a missing one is a clean refusal. */
	adapters: Partial<Record<Route["provider"], ModelAdapter>>;
	log: OutboundLog;
	catalog: CatalogEntry[];
	/** The qualification records for the routes; checked before any request. */
	records: Parameters<typeof isQualified>[0];
	timeoutMs?: number;
	/** Injected clock for tests; defaults to the wall clock. */
	now?: () => Date;
}

export function createPort(deps: PortDeps) {
	const timeoutMs = deps.timeoutMs ?? 30_000;
	const now = deps.now ?? (() => new Date());

	function costMicroUsd(provider: string, modelId: string, tokensIn: number, tokensOut: number): string {
		const entry = deps.catalog.find((e) => e.provider === provider && e.modelId === modelId);
		if (!entry) return "0";
		// $ per million tokens: tokens * price is already micro-USD.
		return String(Math.round(tokensIn * entry.inputPerMillion + tokensOut * entry.outputPerMillion));
	}

	return async function run<T>(req: PortRequest): Promise<PortResult<T>> {
		const route: Route = { duty: req.duty, provider: req.provider, modelId: req.modelId };
		const startedAt = now().toISOString();
		const base = {
			requestId: req.requestId,
			tenant: req.tenant,
			duty: req.duty,
			provider: req.provider,
			modelId: req.modelId,
			startedAt,
		};

		// The route is checked before anything leaves: an unqualified model
		// gets zero bytes, and the log proves it.
		if (!isQualified(deps.records, route)) {
			await deps.log.write({
				...base,
				status: "unqualified",
				tokensIn: 0,
				tokensOut: 0,
				costMicroUsd: "0",
				finishedAt: now().toISOString(),
				error: routeRefusal(route),
			});
			return { ok: false, code: "unqualified", message: routeRefusal(route) };
		}

		// Open the row BEFORE the request leaves.
		await deps.log.write({
			...base,
			status: "sent",
			tokensIn: 0,
			tokensOut: 0,
			costMicroUsd: "0",
		});

		const adapter = deps.adapters[req.provider];
		if (!adapter) {
			const message = `no adapter for provider ${req.provider}`;
			await deps.log.write({
				...base,
				status: "unqualified",
				tokensIn: 0,
				tokensOut: 0,
				costMicroUsd: "0",
				finishedAt: now().toISOString(),
				error: message,
			});
			return { ok: false, code: "provider", message };
		}
		let reply: Awaited<ReturnType<ModelAdapter["run"]>>;
		try {
			reply = await Promise.race([
				adapter.run({ modelId: req.modelId, ...req.call }),
				new Promise<never>((_, reject) =>
					setTimeout(() => reject(new Error("timeout")), timeoutMs),
				),
			]);
		} catch (error) {
			const message = (error as Error).message === "timeout" ? "timeout" : String(error);
			await deps.log.write({
				...base,
				status: message === "timeout" ? "timeout" : "error",
				tokensIn: 0,
				tokensOut: 0,
				costMicroUsd: "0",
				finishedAt: now().toISOString(),
				error: message,
			});
			return message === "timeout"
				? { ok: false, code: "timeout", message: "the model request timed out" }
				: { ok: false, code: "provider", message };
		}

		const cost = costMicroUsd(req.provider, req.modelId, reply.tokensIn, reply.tokensOut);
		const parsed = req.schema.safeParse(reply.text);
		await deps.log.write({
			...base,
			status: "completed",
			tokensIn: reply.tokensIn,
			tokensOut: reply.tokensOut,
			costMicroUsd: cost,
			finishedAt: now().toISOString(),
		});

		if (!parsed.success) {
			return {
				ok: false,
				code: "schema",
				message: `the model's answer failed its schema: ${parsed.error.message}`,
			};
		}
		return { ok: true, value: parsed.data as T, tokensIn: reply.tokensIn, tokensOut: reply.tokensOut, costMicroUsd: cost };
	};
}
