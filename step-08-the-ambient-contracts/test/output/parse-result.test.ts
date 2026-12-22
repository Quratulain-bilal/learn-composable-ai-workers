import { describe, expect, it } from "vitest";
import { parseResult, type RawOutput } from "../../src/output/parse-result";

const ctx = { role: "ledger-desk", schemaId: "ledger-desk.result@1.0.0" };

const option = {
	id: "pay-thursday",
	invoiceId: "MF-2291",
	amount: "84000.00",
	payDate: "2027-03-04",
	balanceOnPayday: { value: "126000.00", computedBy: "code" },
	reasons: ["the supplier asked for Thursday"],
	ksorRules: ["ksor/approved-payment-run@v2"],
	interrupt: true,
};

const completed = {
	status: "completed",
	role: "ledger-desk",
	schema: "ledger-desk.result@1.0.0",
	summary: "Metro Flour wants paying before Friday.",
	options: [option],
};

const raw = (over: Partial<RawOutput>): RawOutput => ({ text: "", ...over });

describe("parseResult", () => {
	it("takes a valid structured output", () => {
		const out = parseResult(raw({ structured: completed }), ctx);
		expect(out.result.status).toBe("completed");
		expect(out.repairPrompt).toBeNull();
	});

	it("takes valid JSON in the text", () => {
		expect(parseResult(raw({ text: JSON.stringify(completed) }), ctx).result.status).toBe("completed");
	});

	it("takes JSON wrapped in prose", () => {
		const text = `Here is my answer:\n\`\`\`json\n${JSON.stringify(completed)}\n\`\`\`\nHope it helps.`;
		expect(parseResult(raw({ text }), ctx).result.status).toBe("completed");
	});

	it("maps a refusal to refused, with its reason code, and never offers a repair", () => {
		const out = parseResult(raw({ text: "I can't do that: it is outside what I am allowed to do." }), ctx);
		expect(out.result.status).toBe("refused");
		if (out.result.status === "refused") expect(out.result.code).toBe("policy");
		// A repair could talk a refusal into something else - so there is none.
		expect(out.repairPrompt).toBeNull();
	});

	it("maps a cut-off answer to needs_review (cut-off), and offers no repair", () => {
		const out = parseResult(raw({ text: '{"status":"completed","role":"ledger-desk"', finishReason: "length" }), ctx);
		expect(out.result.status).toBe("needs_review");
		if (out.result.status === "needs_review") expect(out.result.why).toBe("cut-off");
		expect(out.repairPrompt).toBeNull();
	});

	it("maps free text to needs_review (invalid), keeps the raw, and offers one repair", () => {
		const out = parseResult(raw({ text: "I think Metro Flour should be paid on Thursday." }), ctx);
		expect(out.result.status).toBe("needs_review");
		if (out.result.status === "needs_review") {
			expect(out.result.why).toBe("invalid");
			expect(out.result.raw).toContain("Metro Flour");
		}
		expect(out.repairPrompt).toContain("ledger-desk.result@1.0.0");
	});

	it("maps valid JSON in the wrong shape to needs_review (invalid)", () => {
		const out = parseResult(raw({ text: JSON.stringify({ status: "completed", answer: "pay now" }) }), ctx);
		expect(out.result.status).toBe("needs_review");
		expect(out.repairPrompt).not.toBeNull();
	});

	it("maps the runtime's own structured-output failure to needs_review, not a crash", () => {
		const out = parseResult(raw({ runtimeError: "error_max_structured_output_retries" }), ctx);
		expect(out.result.status).toBe("needs_review");
		if (out.result.status === "needs_review") {
			expect(out.result.why).toBe("invalid");
			expect(out.result.reason).toContain("structured");
		}
	});

	it("catches an amount as text, a model-computed balance and a missing citation before use", () => {
		const bad = [
			{ ...completed, options: [{ ...option, amount: "PKR 84,000" }] },
			{ ...completed, options: [{ ...option, balanceOnPayday: { value: "126000.00", computedBy: "model" } }] },
			{ ...completed, options: [{ ...option, ksorRules: [] }] },
		];
		for (const payload of bad) {
			const out = parseResult(raw({ structured: payload }), ctx);
			expect(out.result.status).toBe("needs_review");
		}
	});

	it("sends a low self-reported confidence to a person, never to an approval", () => {
		const out = parseResult(raw({ structured: { ...completed, confidence: 0.2 } }), ctx);
		expect(out.result.status).toBe("needs_review");
		if (out.result.status === "needs_review") expect(out.result.why).toBe("unsure");
	});

	it("keeps a high confidence as completed", () => {
		expect(parseResult(raw({ structured: { ...completed, confidence: 0.9 } }), ctx).result.status).toBe("completed");
	});

	it("after the one repair, a still-invalid answer is needs_review, not another repair", () => {
		const first = parseResult(raw({ text: "not json" }), ctx);
		expect(first.repairPrompt).not.toBeNull();
		const second = parseResult(raw({ text: "still not json" }), ctx);
		expect(second.result.status).toBe("needs_review");
		// parseResult never repairs by itself; the caller may send repairPrompt once.
		expect(second.repairPrompt).not.toBeNull();
	});
});
describe("the repair is bounded by the parser, not by the caller", () => {
	it("accepts one repair, records the raw it replaced, and offers no second", () => {
		const first = parseResult(raw({ text: "not json" }), ctx);
		expect(first.repairPrompt).not.toBeNull();
		const repaired = parseResult(raw({ structured: completed }), ctx, first);
		expect(repaired.result.status).toBe("completed");
		expect(repaired.repairedFrom).toBe(first.raw);
		expect(repaired.repairPrompt).toBeNull();
	});

	it("refuses a second repair, even of another shape failure", () => {
		const first = parseResult(raw({ text: "not json" }), ctx);
		const second = parseResult(raw({ text: "still not json" }), ctx, first);
		const third = parseResult(raw({ structured: completed }), ctx, second);
		expect(third.result.status).toBe("needs_review");
		if (third.result.status === "needs_review") expect(third.result.reason).toContain("once");
	});

	it("refuses to repair a refusal - a repair may never change what the answer means", () => {
		const refusal = parseResult(raw({ text: "I can't do that: it is outside what I am allowed to do." }), ctx);
		expect(refusal.result.status).toBe("refused");
		const attempted = parseResult(raw({ structured: completed }), ctx, refusal);
		expect(attempted.result.status).toBe("needs_review");
		if (attempted.result.status === "needs_review") expect(attempted.result.reason).toContain("shape failure");
	});

	it("refuses to repair a cut-off answer", () => {
		const cut = parseResult(raw({ text: '{"status":"completed"', finishReason: "length" }), ctx);
		const attempted = parseResult(raw({ structured: completed }), ctx, cut);
		expect(attempted.result.status).toBe("needs_review");
	});
});