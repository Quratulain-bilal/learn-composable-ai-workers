import { z } from "zod";

/**
 * The identity brick's contracts: the worker's principal per company, and its
 * budget.
 *
 * The worker acts only as its own principal - never with a person's mailbox,
 * account or key. Keys are referenced by name and resolved only behind the
 * door; the runtime is given a principal id, never a key.
 */

const ORG = /^org:[a-z0-9][a-z0-9-]*$/;

export const Principal = z.object({
	workerId: z.string().min(1),
	company: z.string().regex(ORG, "org:<slug>"),
	displayName: z.string().min(1),
	/** Its own address, never a person's. */
	address: z.string().email(),
	/** The Role Contract version it carries. */
	roleContractVersion: z.string().regex(/^[\w-]+@\d+\.\d+\.\d+$/, "name@major.minor.patch"),
	/** The person accountable for it. */
	accountablePerson: z.string().min(1),
});

/** What a budget counts, so a limit is never about one kind of spend only. */
export const SpendKind = z.enum(["model_call", "browser_session", "computer_time", "paid_service"]);

export const Budget = z.object({
	perTask: z.object({
		maxCostUsd: z.number().nonnegative(),
		maxTurns: z.number().int().positive(),
		maxSeconds: z.number().int().positive(),
	}),
	perDutyPerDay: z.object({
		maxCostUsd: z.number().nonnegative(),
		maxRuns: z.number().int().positive(),
	}),
	perCompanyPerMonth: z.object({
		maxCostUsd: z.number().nonnegative(),
	}),
	counts: z.array(SpendKind).min(1),
});

/** One spend, as the meter records it. */
export const Spend = z.object({
	kind: SpendKind,
	amountUsd: z.number().nonnegative(),
	taskId: z.string().min(1),
	dutyId: z.string().min(1),
	company: z.string().regex(ORG),
	at: z.string().min(1),
});

export type Principal = z.infer<typeof Principal>;
export type Budget = z.infer<typeof Budget>;
export type Spend = z.infer<typeof Spend>;
export type SpendKind = z.infer<typeof SpendKind>;

/** What the meter has spent so far, and the limits it is checked against. */
export type SpentSoFar = {
	taskUsd: number;
	dutyTodayUsd: number;
	dutyTodayRuns: number;
	companyMonthUsd: number;
};

export type BudgetCheck = { allowed: boolean; reason?: string };

/**
 * The budget check `authorize` runs before a spending action. It fails closed:
 * a limit that would be passed stops the work, and the reason names which one.
 */
export function checkBudget(budget: Budget, next: { amountUsd: number }, spent: SpentSoFar): BudgetCheck {
	if (spent.taskUsd + next.amountUsd > budget.perTask.maxCostUsd) {
		return { allowed: false, reason: `this task has spent ${spent.taskUsd.toFixed(4)} USD; ${next.amountUsd.toFixed(4)} more would pass its limit of ${budget.perTask.maxCostUsd}` };
	}
	if (spent.dutyTodayUsd + next.amountUsd > budget.perDutyPerDay.maxCostUsd) {
		return { allowed: false, reason: `this duty has spent ${spent.dutyTodayUsd.toFixed(4)} USD today; ${next.amountUsd.toFixed(4)} more would pass its daily limit of ${budget.perDutyPerDay.maxCostUsd}` };
	}
	if (spent.dutyTodayRuns >= budget.perDutyPerDay.maxRuns) {
		return { allowed: false, reason: `this duty has run ${spent.dutyTodayRuns} times today, its limit of ${budget.perDutyPerDay.maxRuns}` };
	}
	if (spent.companyMonthUsd + next.amountUsd > budget.perCompanyPerMonth.maxCostUsd) {
		return { allowed: false, reason: `this company has spent ${spent.companyMonthUsd.toFixed(4)} USD this month; ${next.amountUsd.toFixed(4)} more would pass its limit of ${budget.perCompanyPerMonth.maxCostUsd}` };
	}
	return { allowed: true };
}
