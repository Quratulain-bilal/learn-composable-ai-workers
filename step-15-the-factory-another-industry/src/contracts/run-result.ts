import { z } from "zod";

/**
 * The output contract: one result schema per role, versioned, and the registry
 * the role manifest names by id.
 *
 * A result is exactly one of:
 *  - `completed`   the role's typed payload - a proposal, not an approval
 *  - `quiet`       the duty ran and nothing needs anyone: a result, not an empty answer
 *  - `refused`     a reason code
 *  - `needs_review` why a person must look: invalid, cut off, out of scope, unsure
 *  - `failed`      it did not finish
 *
 * Every path from a runtime goes through `parseResult()` (src/output/) before
 * anything downstream sees it.
 */

export const RESULT_SCHEMA_ID = "ledger-desk.result@1.0.0";
export const SHIFA_RESULT_SCHEMA_ID = "shifa-physio-billing.result@1.0.0";

const Role = z.string().min(1);
const SchemaId = z.string().min(1);

/** Money is a decimal string: never a float, never text with a currency in it. */
export const Money = z.string().regex(/^\d+(\.\d{1,2})?$/, "a decimal amount, as a string");

/**
 * The payday balance is computed by code, never by the model, so the result
 * says who computed it - and only "code" is allowed.
 */
export const ComputedMoney = z.object({
	value: Money,
	computedBy: z.literal("code"),
});

/** One option a person may choose. It is a proposal: nothing here approves it. */
export const ResultOption = z.object({
	id: z.string().min(1),
	invoiceId: z.string().min(1),
	amount: Money,
	payDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "a date, YYYY-MM-DD"),
	balanceOnPayday: ComputedMoney,
	reasons: z.array(z.string().min(1)).min(1),
	/** The KSoR rules this option rests on: an option with no citation is not usable. */
	ksorRules: z.array(z.string().min(1)).min(1),
	interrupt: z.boolean(),
});

const ResultBase = {
	role: Role,
	schema: SchemaId,
};

export const Completed = z
	.object({
		...ResultBase,
		status: z.literal("completed"),
		summary: z.string().min(1),
		options: z.array(ResultOption).default([]),
		/** Optional, and it can only make the worker more careful (see the design call). */
		confidence: z.number().min(0).max(1).optional(),
	})
	.strict();

export const Quiet = z
	.object({
		...ResultBase,
		status: z.literal("quiet"),
		/** Why nothing needs anyone. A quiet day is a pass, and this is its reason. */
		reason: z.string().min(1),
	})
	.strict();

export const Refused = z
	.object({
		...ResultBase,
		status: z.literal("refused"),
		code: z.enum(["out-of-scope", "policy", "untrusted-instruction", "missing-data"]),
		reason: z.string().min(1),
	})
	.strict();

export const NeedsReview = z
	.object({
		...ResultBase,
		status: z.literal("needs_review"),
		why: z.enum(["invalid", "cut-off", "out-of-scope", "unsure"]),
		reason: z.string().min(1),
		/** The raw output is kept with the case, always. */
		raw: z.string(),
	})
	.strict();

export const Failed = z
	.object({
		...ResultBase,
		status: z.literal("failed"),
		reason: z.string().min(1),
		raw: z.string(),
	})
	.strict();

export const RunResult = z
	.discriminatedUnion("status", [Completed, Quiet, Refused, NeedsReview, Failed])
	.superRefine((result, ctx) => {
		if (result.schema !== RESULT_SCHEMA_ID) {
			ctx.addIssue({ code: "custom", path: ["schema"], message: `not a registered schema: ${result.schema}` });
		}
		if (result.status === "completed" && result.options.length === 0 && result.summary.trim().length === 0) {
			ctx.addIssue({ code: "custom", path: ["summary"], message: "a completed result must say something, or be quiet" });
		}
	});

export type ResultOption = z.infer<typeof ResultOption>;
export type Completed = z.infer<typeof Completed>;
export type Quiet = z.infer<typeof Quiet>;
export type Refused = z.infer<typeof Refused>;
export type NeedsReview = z.infer<typeof NeedsReview>;
export type Failed = z.infer<typeof Failed>;
export type RunResult = z.infer<typeof RunResult>;

/** The registry: the role manifest names one of these by id and version. */
export const RESULT_SCHEMAS = {
	[RESULT_SCHEMA_ID]: { role: "ledger-desk", version: "1.0.0", schema: RunResult },
	[SHIFA_RESULT_SCHEMA_ID]: { role: "shifa-physio-billing", version: "1", schema: RunResult },
} as const;

export function isRegistered(id: string): boolean {
	return Object.prototype.hasOwnProperty.call(RESULT_SCHEMAS, id);
}

/** The JSON Schema a runtime is given, from the same Zod schema. */
export function jsonSchemaOf(id: string): Record<string, unknown> {
	const entry = RESULT_SCHEMAS[id as keyof typeof RESULT_SCHEMAS];
	if (!entry) throw new Error(`not a registered schema: ${id}`);
	return z.toJSONSchema(entry.schema, { unrepresentable: "any" }) as Record<string, unknown>;
}
