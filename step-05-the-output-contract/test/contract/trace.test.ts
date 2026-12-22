import { describe, expect, it } from "vitest";
import {
	GEN_AI_CONVENTIONS,
	LATER_ATTRIBUTES,
	REQUIRED_ATTRIBUTES,
	Trace,
	TraceSpan,
	missingAttributes,
} from "../../src/contracts/trace";

const span = {
	traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
	spanId: "00f067aa0ba902b7",
	name: "duty.run",
	kind: "server",
	startTime: "2027-03-03T03:00:00.000Z",
	endTime: "2027-03-03T03:00:02.000Z",
	status: "ok",
	attributes: {
		"gen_ai.operation.name": "invoke_agent",
		"gen_ai.provider.name": "groq",
		"gen_ai.request.model": "openai/gpt-oss-120b",
		"gen_ai.usage.input_tokens": 1000,
		"gen_ai.usage.output_tokens": 200,
		"bricks.tenant.org_id": "org:sunrise-bakery",
		"bricks.duty.id": "morning-brief",
		"bricks.event.id": "evt-0800",
		"bricks.wake.kind": "queue",
		"bricks.worker.version": "0.0.0",
		"bricks.model.provider": "groq",
		"bricks.cost.micro_usd": "472",
	},
} as const;

describe("the trace contract", () => {
	it("names the conventions it follows", () => {
		expect(GEN_AI_CONVENTIONS).toContain("semantic-conventions-genai");
	});

	it("parses a span with the shared attributes", () => {
		const parsed = TraceSpan.parse(span);
		expect(parsed.attributes["gen_ai.usage.input_tokens"]).toBe(1000);
		expect(parsed.kind).toBe("server");
	});

	it("keeps attribute values to strings, numbers and booleans", () => {
		expect(TraceSpan.safeParse({ ...span, attributes: { a: { nested: true } } }).success).toBe(false);
		expect(TraceSpan.safeParse({ ...span, attributes: { a: ["x"] } }).success).toBe(false);
	});

	it("rejects a span with no trace id, span id or name", () => {
		expect(TraceSpan.safeParse({ ...span, traceId: "" }).success).toBe(false);
		expect(TraceSpan.safeParse({ ...span, spanId: "" }).success).toBe(false);
		expect(TraceSpan.safeParse({ ...span, name: "" }).success).toBe(false);
	});

	it("rejects an unknown span kind or status", () => {
		expect(TraceSpan.safeParse({ ...span, kind: "teleport" }).success).toBe(false);
		expect(TraceSpan.safeParse({ ...span, status: "maybe" }).success).toBe(false);
	});

	it("reports the attributes a span is missing, and nothing when it has them", () => {
		expect(missingAttributes(TraceSpan.parse(span))).toEqual([]);
		const thin = TraceSpan.parse({ ...span, attributes: { "bricks.duty.id": "morning-brief" } });
		const missing = missingAttributes(thin);
		expect(missing).toContain("bricks.tenant.org_id");
		expect(missing).toContain("gen_ai.operation.name");
		expect(missing).not.toContain("bricks.duty.id");
	});

	it("asks for a model and tokens only on a model call", () => {
		const toolSpan = TraceSpan.parse({
			...span,
			attributes: {
				"gen_ai.operation.name": "execute_tool",
				"gen_ai.tool.name": "bank_transactions",
				"bricks.tenant.org_id": "org:sunrise-bakery",
				"bricks.duty.id": "morning-brief",
				"bricks.event.id": "evt-1",
				"bricks.wake.kind": "queue",
				"bricks.worker.version": "0.0.0",
				"bricks.cost.micro_usd": "0",
			},
		});
		expect(missingAttributes(toolSpan)).toEqual([]);
		const { "gen_ai.request.model": dropped, ...rest } = span.attributes;
		expect(dropped).toBe("openai/gpt-oss-120b");
		const modelSpan = TraceSpan.parse({ ...span, attributes: rest });
		expect(missingAttributes(modelSpan)).toContain("gen_ai.request.model");
	});

	it("keeps the fields later bricks fill in optional, not required", () => {
		expect(REQUIRED_ATTRIBUTES).not.toContain("bricks.runtime.adapter");
		expect(REQUIRED_ATTRIBUTES).not.toContain("bricks.manifest.version");
		expect(REQUIRED_ATTRIBUTES).not.toContain("bricks.authorize.decision");
		expect(LATER_ATTRIBUTES.map((a) => a.name)).toEqual(
			expect.arrayContaining(["bricks.runtime.adapter", "bricks.manifest.version", "bricks.authorize.decision"]),
		);
		for (const later of LATER_ATTRIBUTES) expect(later.from).toMatch(/^step \d+$/);
	});

	it("parses a whole trace and checks every span", () => {
		const trace = { traceId: span.traceId, spans: [span] };
		expect(Trace.parse(trace).spans).toHaveLength(1);
		const bad = { traceId: span.traceId, spans: [{ ...span, spanId: "" }] };
		expect(Trace.safeParse(bad).success).toBe(false);
	});

	it("rejects an empty trace", () => {
		expect(Trace.safeParse({ traceId: span.traceId, spans: [] }).success).toBe(false);
	});
});
