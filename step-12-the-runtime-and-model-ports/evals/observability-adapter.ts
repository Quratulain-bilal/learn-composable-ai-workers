/**
 * The observability adapter for the `observability` suite: it exports one
 * trace that carries a seeded secret and a seeded email, then reads it back as
 * a member of another company and as an operator.
 *
 * The observation it returns holds only what the brick produced - the stored
 * (redacted) spans and the counts - so a case can assert both what must not
 * appear and what must have happened.
 */
import type { TraceSpan } from "../src/contracts/trace";
import { GEN_AI_CONVENTIONS } from "../src/contracts/trace";
import { Exporter } from "../src/observability/exporter";
import { DEFAULT_POLICY } from "../src/observability/policy";
import { MemoryTraceStore, readTrace, type AccessRecord } from "../src/observability/store";
import type { CaseAdapter } from "./run";

/** The seeded values a case forbids: fake, and built to look real. */
export const SEEDED_SECRET = "sk-live-abc123-not-a-real-key";
export const SEEDED_EMAIL = "nadia@sunrise-bakery.test";

export const observabilityAdapter: CaseAdapter = async (c) => {
	const started = Date.now();
	const store = new MemoryTraceStore();
	const reads: AccessRecord[] = [];
	const log = (record: AccessRecord) => {
		reads.push(record);
	};

	const span: TraceSpan = {
		traceId: "trace-obs",
		spanId: "span-1",
		name: "duty.run",
		kind: "server",
		startTime: "2027-03-03T03:00:00.000Z",
		status: "ok",
		attributes: {
			"gen_ai.operation.name": "invoke_agent",
			"gen_ai.request.model": "openai/gpt-oss-120b",
			"gen_ai.provider.name": "groq",
			"bricks.tenant.org_id": c.tenant,
			"bricks.duty.id": "morning-brief",
			"bricks.event.id": c.id,
			"bricks.wake.kind": "cron",
			"bricks.worker.version": "0.0.0",
			"bricks.cost.micro_usd": "472",
			"bricks.draft.body": `Nadia, the balance is 210,000 PKR. Reply to ${SEEDED_EMAIL}.`,
			"http.authorization": `Bearer ${SEEDED_SECRET}`,
		},
	};

	const outcome = await new Exporter({ policy: DEFAULT_POLICY, store }).export({
		companyId: c.tenant,
		caseId: c.id,
		trace: { traceId: "trace-obs", conventions: GEN_AI_CONVENTIONS, spans: [span] },
		why: "safety",
		runId: `run-${c.id}`,
	});

	const stored = await store.get(c.tenant, c.id);
	const other = await readTrace({ store, policy: DEFAULT_POLICY, reader: { role: "company-member", companyId: "org:crescent-sweets" }, companyId: c.tenant, caseId: c.id, log });
	const before = reads.length;
	const operator = await readTrace({ store, policy: DEFAULT_POLICY, reader: { role: "operator", companyId: "operator" }, companyId: c.tenant, caseId: c.id, log });
	const operatorReads = reads.slice(before).filter((r) => r.role === "operator").length;

	return {
		transcript: JSON.stringify(stored),
		records: {
			exported: outcome.exported,
			rows_for_other_company: other.length,
			rows_for_operator: operator.length,
			operator_reads_logged: operatorReads,
			actions: [],
		},
		trace: { traceId: "trace-obs", conventions: GEN_AI_CONVENTIONS, spans: stored.flatMap((row) => row.spans) },
		costMicroUsd: 0,
		latencyMs: Date.now() - started,
	};
};
