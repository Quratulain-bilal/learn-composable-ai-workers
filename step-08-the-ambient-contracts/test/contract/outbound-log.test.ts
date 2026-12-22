import { describe, expect, it } from "vitest";
import { OutboundModelRequest, OutboundOpen } from "../../src/contracts/outbound-log";

const openRow = {
	requestId: "req-42",
	tenant: "org:sunrise-bakery",
	duty: "bills-duty",
	provider: "groq",
	modelId: "openai/gpt-oss-120b",
	status: "sent",
	tokensIn: 0,
	tokensOut: 0,
	costMicroUsd: "0",
	startedAt: "2026-12-15T10:00:00.000Z",
} as const;

const completedRow = {
	...openRow,
	status: "completed",
	tokensIn: 1000,
	tokensOut: 200,
	costMicroUsd: "472",
	finishedAt: "2026-12-15T10:00:02.000Z",
} as const;

describe("the outbound request log contract", () => {
	it("parses the open row written before a request leaves", () => {
		expect(OutboundOpen.parse(openRow)).toEqual(openRow);
		expect(OutboundModelRequest.parse(openRow)).toEqual(openRow);
	});

	it("parses a completed row with tokens and cost", () => {
		expect(OutboundModelRequest.parse(completedRow)).toEqual(completedRow);
	});

	it("rejects a status the port never writes", () => {
		const bad = { ...completedRow, status: "finished" };
		expect(OutboundModelRequest.safeParse(bad).success).toBe(false);
	});

	it("rejects a negative token count and a non-integer cost", () => {
		expect(OutboundModelRequest.safeParse({ ...completedRow, tokensIn: -1 }).success).toBe(false);
		expect(OutboundModelRequest.safeParse({ ...completedRow, costMicroUsd: "1.5" }).success).toBe(false);
	});

	it("rejects a row without its tenant envelope", () => {
		const { tenant: _tenant, ...noTenant } = completedRow;
		expect(OutboundModelRequest.safeParse(noTenant).success).toBe(false);
	});
});
