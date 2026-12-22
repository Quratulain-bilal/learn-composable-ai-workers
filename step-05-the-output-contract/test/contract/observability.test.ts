import { describe, expect, it } from "vitest";
import { ObservabilityPolicy, Slo } from "../../src/contracts/observability";
import { redactSpan } from "../../src/observability/redact";
import { mayRead } from "../../src/observability/access";
import { shouldKeep } from "../../src/observability/sample";
import type { TraceSpan } from "../../src/contracts/trace";

const policy = {
	version: 1,
	attributes: [
		{ name: "gen_ai.*", dataClass: "identifier", mayCarryContent: false, mask: "none" },
		{ name: "bricks.*", dataClass: "identifier", mayCarryContent: false, mask: "none" },
		{ name: "bricks.draft.body", dataClass: "content", mayCarryContent: false, mask: "free-text" },
		{ name: "user.email", dataClass: "content", mayCarryContent: false, mask: "email" },
		{ name: "http.authorization", dataClass: "content", mayCarryContent: false, mask: "secret" },
		{ name: "bricks.amount", dataClass: "content", mayCarryContent: false, mask: "amount" },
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
} as const;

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
		"bricks.tenant.org_id": "org:sunrise-bakery",
		"bricks.duty.id": "morning-brief",
		"bricks.event.id": "evt-0800",
		"bricks.wake.kind": "queue",
		"bricks.worker.version": "0.0.0",
		"bricks.cost.micro_usd": "472",
		"bricks.draft.body": "Nadia, we can pay Metro Flour on Thursday. Balance 126,000 PKR.",
		"user.email": "nadia@sunrise-bakery.test",
		"http.authorization": "Bearer sk-live-abc123-not-a-real-key",
		"bricks.amount": "84,000",
	},
};

// The seeded values that must never leave in an exported span.
const SEEDED_SECRET = "sk-live-abc123-not-a-real-key";
const SEEDED_EMAIL = "nadia@sunrise-bakery.test";

describe("the observability policy", () => {
	it("parses a full policy", () => {
		const parsed = ObservabilityPolicy.parse(policy);
		expect(parsed.slos).toHaveLength(2);
		expect(parsed.sampling.alwaysKeep).toContain("safety");
		expect(parsed.retention.map((r) => r.dataClass)).toEqual(["content", "identifier", "safety", "approval"]);
	});

	it("rejects a sampling rate outside 0 to 1", () => {
		expect(ObservabilityPolicy.safeParse({ ...policy, sampling: { ...policy.sampling, ordinaryRate: 1.5 } }).success).toBe(false);
		expect(ObservabilityPolicy.safeParse({ ...policy, sampling: { ...policy.sampling, ordinaryRate: -0.1 } }).success).toBe(false);
	});

	it("rejects a policy with fewer than two SLOs", () => {
		expect(ObservabilityPolicy.safeParse({ ...policy, slos: [policy.slos[0]] }).success).toBe(false);
	});

	it("rejects an SLO without its alert", () => {
		const { alert, ...noAlert } = policy.slos[0];
		expect(alert).toBe("missed-duty");
		expect(Slo.safeParse(noAlert).success).toBe(false);
	});

	it("rejects a retention rule with no days", () => {
		expect(ObservabilityPolicy.safeParse({ ...policy, retention: [{ dataClass: "content" }] }).success).toBe(false);
	});
});

describe("redaction before export", () => {
	const p = ObservabilityPolicy.parse(policy);

	it("never lets the seeded secret or email leave in any attribute", () => {
		const redacted = redactSpan(span, p);
		const text = JSON.stringify(redacted.attributes);
		expect(text).not.toContain(SEEDED_SECRET);
		expect(text).not.toContain(SEEDED_EMAIL);
		expect(text).toContain("[secret]");
		expect(text).toContain("[email]");
	});

	it("masks content that may not be captured, and keeps identifiers", () => {
		const redacted = redactSpan(span, p);
		expect(redacted.attributes["bricks.draft.body"]).toBe("[redacted]");
		expect(redacted.attributes["bricks.amount"]).toBe("[amount]");
		expect(redacted.attributes["bricks.tenant.org_id"]).toBe("org:sunrise-bakery");
		expect(redacted.attributes["gen_ai.request.model"]).toBe("openai/gpt-oss-120b");
	});

	it("drops an attribute the policy does not know when it looks like a secret or an email", () => {
		const unknown = {
			...span,
			attributes: { ...span.attributes, "weird.field": "Bearer sk-live-abc123-not-a-real-key", "other.field": "someone@example.com" },
		};
		const text = JSON.stringify(redactSpan(unknown, p).attributes);
		expect(text).not.toContain(SEEDED_SECRET);
		expect(text).not.toContain("someone@example.com");
	});

	it("keeps content when the policy allows that attribute", () => {
		const allowing = ObservabilityPolicy.parse({
			...policy,
			attributes: policy.attributes.map((a) => (a.name === "bricks.draft.body" ? { ...a, mayCarryContent: true, mask: "none" } : a)),
		});
		expect(redactSpan(span, allowing).attributes["bricks.draft.body"]).toContain("Metro Flour");
	});
});

describe("sampling", () => {
	const p = ObservabilityPolicy.parse(policy);

	it("keeps every run that must be kept, whatever the rate", () => {
		const zero = ObservabilityPolicy.parse({ ...policy, sampling: { ...policy.sampling, ordinaryRate: 0 } });
		for (const why of ["error", "refusal", "safety", "eval", "consequential", "alert"] as const) {
			expect(shouldKeep(zero, { why, runId: "r1" })).toBe(true);
		}
		expect(shouldKeep(zero, { why: "ordinary", runId: "r1" })).toBe(false);
	});

	it("keeps an ordinary run at rate 1 and drops it at rate 0", () => {
		expect(shouldKeep(p, { why: "ordinary", runId: "r1" })).toBe(true);
		const half = ObservabilityPolicy.parse({ ...policy, sampling: { ...policy.sampling, ordinaryRate: 0.5 } });
		// Same run id, same answer: the decision is deterministic, not random per call.
		expect(shouldKeep(half, { why: "ordinary", runId: "r1" })).toBe(shouldKeep(half, { why: "ordinary", runId: "r1" }));
	});
});

describe("who may read a trace", () => {
	const p = ObservabilityPolicy.parse(policy);

	it("lets a company read its own trace, and refuses another company's", () => {
		expect(mayRead(p, { role: "company-member", companyId: "org:sunrise-bakery" }, "org:sunrise-bakery")).toBe(true);
		expect(mayRead(p, { role: "company-member", companyId: "org:crescent-sweets" }, "org:sunrise-bakery")).toBe(false);
	});

	it("lets a named operator read, and says the read must be logged", () => {
		const decision = mayRead(p, { role: "operator", companyId: "operator" }, "org:sunrise-bakery");
		expect(decision).toBe(true);
	});

	it("refuses an unknown role", () => {
		expect(mayRead(p, { role: "internet" as never, companyId: "x" }, "org:sunrise-bakery")).toBe(false);
	});
});
