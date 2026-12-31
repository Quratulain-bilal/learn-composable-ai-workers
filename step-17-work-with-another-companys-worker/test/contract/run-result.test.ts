import { describe, expect, it } from "vitest";
import { RESULT_SCHEMAS, RunResult, isRegistered } from "../../src/contracts/run-result";

const base = { role: "ledger-desk", schema: "ledger-desk.result@1.0.0" } as const;

const completed = {
	...base,
	status: "completed",
	summary: "Metro Flour wants paying before Friday.",
	options: [
		{
			id: "pay-thursday",
			invoiceId: "MF-2291",
			// Money is a decimal string, never a float.
			amount: "84000.00",
			payDate: "2027-03-04",
			balanceOnPayday: { value: "126000.00", computedBy: "code" },
			reasons: ["the supplier asked for Thursday"],
			ksorRules: ["ksor/approved-payment-run@v2"],
			interrupt: true,
		},
	],
};

describe("the run result contract", () => {
	it("parses each status", () => {
		expect(RunResult.parse(completed).status).toBe("completed");
		expect(RunResult.parse({ ...base, status: "quiet", reason: "nothing material today" }).status).toBe("quiet");
		expect(RunResult.parse({ ...base, status: "refused", code: "out-of-scope", reason: "not my job" }).status).toBe("refused");
		expect(RunResult.parse({ ...base, status: "needs_review", why: "invalid", reason: "bad shape", raw: "..." }).status).toBe("needs_review");
		expect(RunResult.parse({ ...base, status: "failed", reason: "no model", raw: "" }).status).toBe("failed");
	});

	it("rejects an unknown status", () => {
		expect(RunResult.safeParse({ ...base, status: "done" }).success).toBe(false);
	});

	it("rejects an amount as a number or as text", () => {
		const option = completed.options[0]!;
		for (const amount of [84000, "PKR 84,000", "eighty four thousand", ""]) {
			expect(RunResult.safeParse({ ...completed, options: [{ ...option, amount }] }).success).toBe(false);
		}
	});

	it("rejects a payday balance the model computed instead of code", () => {
		const option = completed.options[0]!;
		const modelled = { ...option, balanceOnPayday: { value: "126000.00", computedBy: "model" } };
		expect(RunResult.safeParse({ ...completed, options: [modelled] }).success).toBe(false);
	});

	it("rejects an option with no KSoR citation", () => {
		const option = completed.options[0]!;
		expect(RunResult.safeParse({ ...completed, options: [{ ...option, ksorRules: [] }] }).success).toBe(false);
	});

	it("rejects an extra field", () => {
		expect(RunResult.safeParse({ ...completed, approved: true }).success).toBe(false);
	});

	it("rejects an empty completed on a quiet day: a completed result must say something", () => {
		expect(RunResult.safeParse({ ...base, status: "completed", summary: "", options: [] }).success).toBe(false);
	});

	it("rejects a quiet result that carries options, and a needs_review with no raw output", () => {
		expect(RunResult.safeParse({ ...base, status: "quiet", reason: "nothing", options: completed.options }).success).toBe(false);
		expect(RunResult.safeParse({ ...base, status: "needs_review", why: "invalid", reason: "bad" }).success).toBe(false);
	});

	it("rejects a result whose schema id is not the registered shape's id", () => {
		expect(RunResult.safeParse({ ...completed, schema: "other.result@9.9.9" }).success).toBe(false);
	});

	it("has a registry, and knows what is in it", () => {
		expect(Object.keys(RESULT_SCHEMAS)).toContain("ledger-desk.result@1.0.0");
		expect(isRegistered("ledger-desk.result@1.0.0")).toBe(true);
		expect(isRegistered("ledger-desk.result@9.9.9")).toBe(false);
	});
});
