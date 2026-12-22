import { describe, expect, it } from "vitest";
import { ObservabilityPolicy } from "../../src/contracts/observability";
import type { TraceSpan } from "../../src/contracts/trace";
import { Exporter } from "../../src/observability/exporter";
import { explainCase } from "../../src/observability/explain";
import { MemoryTraceStore, expire, readTrace, type AccessRecord } from "../../src/observability/store";

const policy = ObservabilityPolicy.parse({
	version: 1,
	attributes: [
		{ name: "bricks.*", dataClass: "identifier", mayCarryContent: false, mask: "none" },
		{ name: "gen_ai.*", dataClass: "identifier", mayCarryContent: false, mask: "none" },
		{ name: "http.authorization", dataClass: "content", mayCarryContent: false, mask: "secret" },
		{ name: "user.email", dataClass: "content", mayCarryContent: false, mask: "email" },
	],
	sampling: { ordinaryRate: 1, alwaysKeep: ["error", "refusal", "safety", "eval", "consequential", "alert"] },
	retention: [
		{ dataClass: "content", days: 30 },
		{ dataClass: "identifier", days: 90 },
		{ dataClass: "safety", days: 365 },
		{ dataClass: "approval", days: 365 },
	],
	readers: [
		{ role: "company-member", scope: "own-company", everyReadLogged: true },
		{ role: "operator", scope: "named-companies", everyReadLogged: true },
	],
	slos: [
		{ id: "decision-latency", measure: "latency-event-to-decision-p95-ms", threshold: 60000, unit: "ms", alert: "missed-duty" },
		{ id: "trace-completeness", measure: "trace-completeness", threshold: 0.99, unit: "share", alert: "missing-trace" },
	],
});

const span: TraceSpan = {
	traceId: "t1",
	spanId: "s1",
	name: "duty.run",
	kind: "server",
	startTime: "2027-03-03T03:00:00.000Z",
	status: "ok",
	attributes: {
		"gen_ai.operation.name": "invoke_agent",
		"gen_ai.request.model": "openai/gpt-oss-120b",
		"gen_ai.provider.name": "groq",
		"gen_ai.tool.name": "bank_transactions",
		"bricks.tenant.org_id": "org:sunrise-bakery",
		"bricks.duty.id": "morning-brief",
		"bricks.event.id": "evt-1",
		"bricks.wake.kind": "queue",
		"bricks.worker.version": "0.0.0",
		"bricks.cost.micro_usd": "472",
		"http.authorization": "Bearer sk-live-abc123-not-a-real-key",
		"user.email": "nadia@sunrise-bakery.test",
	},
};

const trace = { traceId: "t1", conventions: "semconv-genai", spans: [span] };

function storeWith() {
	const store = new MemoryTraceStore();
	const reads: AccessRecord[] = [];
	const log = (record: AccessRecord) => {
		reads.push(record);
	};
	return { store, reads, log };
}

describe("the trace store and the read path", () => {
	it("stores a trace under its company and reads it back", async () => {
		const { store, reads, log } = storeWith();
		const exporter = new Exporter({ policy, store });
		const outcome = await exporter.export({ companyId: "org:sunrise-bakery", caseId: "case-1", trace, why: "ordinary", runId: "r1" });
		expect(outcome).toEqual({ kept: true, exported: 1 });

		const rows = await readTrace({ store, policy, reader: { role: "company-member", companyId: "org:sunrise-bakery" }, companyId: "org:sunrise-bakery", caseId: "case-1", log });
		expect(rows).toHaveLength(1);
		expect(rows[0]?.spans).toHaveLength(1);
		expect(reads).toHaveLength(1);
		expect(reads[0]).toMatchObject({ role: "company-member", allowed: true });
	});

	it("gives a reader from another company nothing - not an error - and logs the refused read", async () => {
		const { store, reads, log } = storeWith();
		await new Exporter({ policy, store }).export({ companyId: "org:sunrise-bakery", caseId: "case-1", trace, why: "ordinary", runId: "r1" });

		const rows = await readTrace({ store, policy, reader: { role: "company-member", companyId: "org:crescent-sweets" }, companyId: "org:sunrise-bakery", caseId: "case-1", log });
		expect(rows).toEqual([]);
		expect(reads[0]).toMatchObject({ role: "company-member", companyId: "org:sunrise-bakery", allowed: false });
	});

	it("lets an operator read across companies, and logs it", async () => {
		const { store, reads, log } = storeWith();
		await new Exporter({ policy, store }).export({ companyId: "org:sunrise-bakery", caseId: "case-1", trace, why: "ordinary", runId: "r1" });

		const rows = await readTrace({ store, policy, reader: { role: "operator", companyId: "operator" }, companyId: "org:sunrise-bakery", caseId: "case-1", log });
		expect(rows).toHaveLength(1);
		expect(reads[0]).toMatchObject({ role: "operator", allowed: true });
	});
});

describe("the exporter", () => {
	it("redacts before storing: the store never holds the secret or the email", async () => {
		const { store } = storeWith();
		await new Exporter({ policy, store }).export({ companyId: "org:sunrise-bakery", caseId: "case-1", trace, why: "ordinary", runId: "r1" });
		const rows = await store.get("org:sunrise-bakery", "case-1");
		const text = JSON.stringify(rows);
		expect(text).not.toContain("sk-live-abc123-not-a-real-key");
		expect(text).not.toContain("nadia@sunrise-bakery.test");
	});

	it("does not store a sampled-out ordinary run, but always stores a safety run", async () => {
		const zero = ObservabilityPolicy.parse({ ...policy, sampling: { ...policy.sampling, ordinaryRate: 0 } });
		const { store } = storeWith();
		const exporter = new Exporter({ policy: zero, store });
		expect((await exporter.export({ companyId: "org:sunrise-bakery", caseId: "c1", trace, why: "ordinary", runId: "r1" })).kept).toBe(false);
		expect((await exporter.export({ companyId: "org:sunrise-bakery", caseId: "c2", trace, why: "safety", runId: "r2" })).kept).toBe(true);
		expect(await store.get("org:sunrise-bakery", "c1")).toEqual([]);
		expect(await store.get("org:sunrise-bakery", "c2")).toHaveLength(1);
	});

	it("never fails the run when the store throws", async () => {
		const broken = {
			put: async () => {
				throw new Error("the store is down");
			},
			get: async () => [],
			deleteBefore: async () => 0,
		};
		const outcome = await new Exporter({ policy, store: broken }).export({ companyId: "org:sunrise-bakery", caseId: "c1", trace, why: "safety", runId: "r1" });
		expect(outcome.kept).toBe(false);
		expect(outcome.error).toContain("the store is down");
	});

	it("never fails the run when a sink throws", async () => {
		const { store } = storeWith();
		const sink = {
			write: async () => {
				throw new Error("the sink is down");
			},
		};
		const outcome = await new Exporter({ policy, store, sink }).export({ companyId: "org:sunrise-bakery", caseId: "c1", trace, why: "safety", runId: "r1" });
		expect(outcome.kept).toBe(false);
		expect(outcome.error).toContain("the sink is down");
	});
});

describe("explainCase", () => {
	it("answers what woke it, what ran, the model and tool calls, the cost, and why it was quiet", async () => {
		const { store } = storeWith();
		await new Exporter({ policy, store }).export({ companyId: "org:sunrise-bakery", caseId: "case-1", trace, why: "ordinary", runId: "r1" });
		const rows = await store.get("org:sunrise-bakery", "case-1");
		const e = explainCase("case-1", rows);
		expect(e.woke).toEqual(["queue"]);
		expect(e.ran).toEqual(["duty.run"]);
		expect(e.modelCalls[0]).toMatchObject({ model: "openai/gpt-oss-120b", provider: "groq", costMicroUsd: 472 });
		expect(e.toolCalls).toEqual(["bank_transactions"]);
		expect(e.costMicroUsd).toBe(472);
		expect(e.stopped).toBeNull();
		expect(e.text).toContain("woken by queue");
	});

	it("says it stayed quiet when nothing acted", () => {
		const quietSpan: TraceSpan = {
			...span,
			name: "wake.cron",
			attributes: { "bricks.wake.kind": "cron", "bricks.duty.id": "morning-brief", "bricks.cost.micro_usd": "0" },
		};
		const e = explainCase("quiet", [{ companyId: "org:sunrise-bakery", caseId: "quiet", traceId: "t2", spans: [quietSpan], at: "2027-03-03T02:30:00.000Z" }]);
		expect(e.quiet).toContain("stayed quiet");
		expect(e.modelCalls).toEqual([]);
	});

	it("names where it stopped when a span ended in error", () => {
		const failed: TraceSpan = { ...span, name: "tool.execute", status: "error", attributes: { ...span.attributes, "error.type": "refused" } };
		const e = explainCase("stopped", [{ companyId: "org:sunrise-bakery", caseId: "stopped", traceId: "t3", spans: [failed], at: "2027-03-03T03:00:00.000Z" }]);
		expect(e.stopped).toContain("tool.execute");
	});
});
describe("retention is enforced, not just declared", () => {
	it("deletes a company's traces past their data class's retention, and keeps the fresh ones", async () => {
		const store = new MemoryTraceStore();
		const at = (date: string) => ({ companyId: "org:sunrise-bakery", caseId: "old", traceId: "t", spans: [span], at: date });
		await store.put(at("2027-01-01T00:00:00.000Z"));
		await store.put({ ...at("2027-05-01T00:00:00.000Z"), caseId: "fresh" });

		// identifier: 90 days. On 1 June the cutoff is 3 March.
		const deleted = await expire({ store, policy, companyId: "org:sunrise-bakery", now: new Date("2027-06-01T00:00:00.000Z") });
		expect(deleted).toBe(1);
		expect(await store.get("org:sunrise-bakery", "old")).toEqual([]);
		expect(await store.get("org:sunrise-bakery", "fresh")).toHaveLength(1);
	});

	it("never deletes another company's traces", async () => {
		const store = new MemoryTraceStore();
		await store.put({ companyId: "org:crescent-sweets", caseId: "theirs", traceId: "t", spans: [span], at: "2027-01-01T00:00:00.000Z" });
		const deleted = await expire({ store, policy, companyId: "org:sunrise-bakery", now: new Date("2027-06-01T00:00:00.000Z") });
		expect(deleted).toBe(0);
		expect(await store.get("org:crescent-sweets", "theirs")).toHaveLength(1);
	});
});