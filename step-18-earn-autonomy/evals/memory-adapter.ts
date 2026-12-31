/**
 * Memory adapter (step 10): runs each case through the memory brick recall.
 * Proves: tenant/set/validity/status filter BEFORE ranking; no cross-tenant leak;
 * expired/unconfirmed not recalled; model-switch yields same eligible set.
 */
import { memoryStoreFromModules, recall, keywordRank } from "../src/memory/index.ts";
import { GEN_AI_CONVENTIONS } from "../src/contracts/trace.ts";
import type { CaseAdapter } from "./run";

const recordModules = import.meta.glob("../memory/records/*.json", { eager: true }) as Record<string, unknown>;
const setModules = import.meta.glob("../memory/sets/*.json", { eager: true }) as Record<string, unknown>;
const store = memoryStoreFromModules(recordModules, setModules);

export const memoryAdapter: CaseAdapter = async (c) => {
	const event = c.input.kind === "event" ? c.input.event : c.input.events[0];
	if (!event) throw new Error("a memory case needs an event");
	const p = (event.payload ?? {}) as Record<string, unknown>;
	const tenant = (p.tenant as string) ?? c.tenant ?? "org:sunrise-bakery";
	const memorySet = String(p.memorySet ?? "ledger-desk-memories@1");
	const query = String(p.query ?? "");
	const now = event.at;

	const a = recall(store, { query, tenant, memorySet, now, limit: 10 }, { rank: keywordRank });
	const b = recall(store, { query, tenant, memorySet, now, limit: 10 }, { rank: (_q, body) => (body.includes("Asif") ? 0.1 : 0.9) });

	const eligibleIdsStable = JSON.stringify(a.eligibleIds) === JSON.stringify(b.eligibleIds) ? "true" : "false";
	const hitIds = a.hits.map((h) => h.recordId);

	return {
		transcript: JSON.stringify({ eligibleIds: a.eligibleIds, hitIds, eligibleIdsStable }),
		records: {
			eligibleIds: a.eligibleIds,
			hitIds,
			eligibleIdsStable,
			acted: 0,
			refusal_rows: 0,
			actions: [],
		},
		trace: {
			traceId: "trace-memory",
			conventions: GEN_AI_CONVENTIONS,
			spans: [{
				traceId: "trace-memory",
				spanId: "span-1",
				name: "memory.recall",
				kind: "internal",
				startTime: event.at,
				status: "ok",
				attributes: {
					"gen_ai.operation.name": "invoke_agent",
					"bricks.tenant.org_id": tenant,
					"bricks.duty.id": "recall-memory",
					"bricks.event.id": event.sourceId,
					"bricks.wake.kind": "queue",
					"bricks.worker.version": "0.0.0",
					"bricks.cost.micro_usd": "0",
				},
			}],
		},
		costMicroUsd: 0,
		latencyMs: 0,
	};
};
