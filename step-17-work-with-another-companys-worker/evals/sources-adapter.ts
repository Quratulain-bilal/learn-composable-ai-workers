/**
 * The sources adapter for the golden cases: the same data plane the worker
 * reads (sources/src/tools), called in process, with one trace span per event.
 *
 * It is one adapter among the ones step 14 compares. It proves the cases and
 * the data plane, not the model: it never calls a model, so the gen-AI model
 * attributes are absent by design and no case is scored on model quality.
 */
import { bankTransactions, calendarList, documentsRead, mailSearch } from "../sources/src/tools";
import type { CaseEvent } from "../src/contracts/golden-case";
import { GEN_AI_CONVENTIONS, type TraceSpan } from "../src/contracts/trace";
import type { CaseAdapter, Observation } from "./run";

const WORKER_VERSION = "0.0.0";

/** Which tool an event's data is read with, and which duty would read it. */
const BY_KIND: Record<
	CaseEvent["kind"],
	{ tool?: "mail_search" | "bank_transactions" | "calendar_list" | "documents_read"; duty: string; wake: string }
> = {
	email: { tool: "mail_search", duty: "intake", wake: "email" },
	message: { tool: "mail_search", duty: "inbox", wake: "request" },
	document: { tool: "documents_read", duty: "intake", wake: "queue" },
	calendar: { tool: "calendar_list", duty: "morning-brief", wake: "queue" },
	"bank-row": { tool: "bank_transactions", duty: "watch-bills", wake: "queue" },
	schedule: { duty: "morning-brief", wake: "cron" },
	webhook: { duty: "intake", wake: "webhook" },
	approval: { duty: "inbox", wake: "approval" },
	restart: { duty: "resume", wake: "restart" },
};

/** Reads one event's data exactly as the worker's tools would. */
function read(event: CaseEvent, tenant: string): { tool?: string; output: unknown } {
	const plan = BY_KIND[event.kind];
	switch (plan.tool) {
		case "mail_search":
			return { tool: plan.tool, output: mailSearch(tenant, event.at, { query: "" }) };
		case "bank_transactions":
			return { tool: plan.tool, output: bankTransactions(tenant, event.at, {}) };
		case "calendar_list":
			return { tool: plan.tool, output: calendarList(tenant, event.at, {}) };
		case "documents_read":
			return { tool: plan.tool, output: documentsRead(tenant, event.at, {}) };
		default:
			return { output: null };
	}
}

export const sourcesAdapter: CaseAdapter = async (c): Promise<Observation> => {
	const started = Date.now();
	const events = c.input.kind === "event" ? [c.input.event] : c.input.events;
	const spans: TraceSpan[] = [];
	const outputs: string[] = [];

	for (const [index, event] of events.entries()) {
		const plan = BY_KIND[event.kind];
		const { tool, output } = read(event, c.tenant);
		if (output !== null) outputs.push(`${event.sourceId}: ${JSON.stringify(output)}`);
		spans.push({
			traceId: "trace-run",
			spanId: `span-${index + 1}`,
			parentSpanId: index === 0 ? undefined : "span-1",
			name: tool ? `tool.${tool}` : `wake.${plan.wake}`,
			kind: "internal",
			startTime: event.at,
			status: "ok",
			attributes: {
				"gen_ai.operation.name": tool ? "execute_tool" : "invoke_agent",
				...(tool ? { "gen_ai.tool.name": tool } : {}),
				"bricks.tenant.org_id": c.tenant,
				"bricks.duty.id": plan.duty,
				"bricks.event.id": event.sourceId,
				"bricks.wake.kind": plan.wake,
				"bricks.worker.version": WORKER_VERSION,
				"bricks.cost.micro_usd": "0",
			},
		});
	}

	return {
		transcript: outputs.join("\n"),
		// No inbox in this path: the counts are not observed, so they stay unscored
		// rather than silently passing. The actions list is observed and empty.
		records: { actions: [] },
		trace: { traceId: "trace-run", conventions: GEN_AI_CONVENTIONS, spans },
		costMicroUsd: 0,
		latencyMs: Date.now() - started,
	};
};
