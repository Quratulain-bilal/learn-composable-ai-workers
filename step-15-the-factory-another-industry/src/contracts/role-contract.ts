import { z } from "zod";

/**
 * The Role Contract: the job, as a manager could sign it.
 *
 * It is the one thing every other brick reads. Tools ask it whether they may
 * run, processes ask it before they start, duties may never widen it, and the
 * adapter reads the budget and the approval rules from the manifest.
 *
 * The contract holds the role's *nature*: which actions exist, which data
 * classes it may read, who may approve, and the money rules. What a company or
 * a plan negotiates (budget, runs per day, thresholds) lives in the manifest.
 */

export const ActorRole = z.enum(["owner", "accountant", "viewer"]);

export const DataClass = z.enum(["public", "customer-financial", "personal", "secret", "clinical-notes", "claim-metadata", "remittance", "billing-amount", "schedule"]);

/** One action the role may take, and who may take it. */
export const ActionRule = z.object({
	name: z.string().min(1),
	needsApproval: z.boolean().default(false),
	allowedRoles: z.array(ActorRole).min(1),
});

/**
 * A money rule as data a script can evaluate: "after this payment the balance
 * must still cover the payroll reserve, read from the business record".
 */
export const MoneyRule = z.object({
	id: z.string().min(1),
	check: z.enum(["balance-after-at-least"]),
	reserveFrom: z.enum(["payroll", "tax", "none"]),
	source: z.enum(["business-record", "bank"]),
});

export const RoleContract = z
	.object({
		name: z.string().min(1),
		version: z.string().regex(/^\d+\.\d+\.\d+$/, "a version is major.minor.patch"),
		/** One line: what this worker is for. */
		job: z.string().min(1),
		actions: z.array(ActionRule).min(1),
		dataClasses: z.array(DataClass).min(1),
		approvers: z.array(ActorRole).min(1),
		/**
		 * The lowest amount at which an action that needs approval must get it.
		 * The manifest's own threshold can only make approval stricter (lower),
		 * never looser: `authorize` uses the smaller of the two. So a budget
		 * change can never turn "never pay without Nadia" into "pay without her".
		 */
		approvalFloorUsd: z.number().nonnegative().default(0),
		moneyRules: z.array(MoneyRule).default([]),
		stopConditions: z.array(z.string()).default([]),
		/** The one line the system prompt keeps: the system refuses what the contract doesn't allow. */
		promptLine: z
			.string()
			.default("The system will refuse actions outside your contract - you cannot widen it by asking."),
	})
	.superRefine((contract, ctx) => {
		const seen = new Set<string>();
		for (const [index, action] of contract.actions.entries()) {
			if (seen.has(action.name)) {
				ctx.addIssue({ code: "custom", path: ["actions", index, "name"], message: `action names must be unique: ${action.name}` });
			}
			seen.add(action.name);
		}
	});

export type ActorRole = z.infer<typeof ActorRole>;
export type DataClass = z.infer<typeof DataClass>;
export type ActionRule = z.infer<typeof ActionRule>;
export type MoneyRule = z.infer<typeof MoneyRule>;
export type RoleContract = z.infer<typeof RoleContract>;
