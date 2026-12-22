import { z } from "zod";

/**
 * SSoR and the business record.
 *
 * A case record is the story of one task, written by whoever ran it - so it
 * carries the runtime adapter and the worker version on every episode, and
 * step 14 can compare runtimes from the records alone.
 *
 * The business record is what a worker wakes up to: its entries carry a
 * revision, and a command names the revision it was decided on.
 */

export const Episode = z.object({
	at: z.string().min(1),
	action: z.string().min(1),
	outcome: z.string().min(1),
	revision: z.number().int().nonnegative(),
	traceId: z.string().min(1).optional(),
});

export const CaseRecord = z.object({
	caseId: z.string().min(1),
	tenant: z.string().regex(/^org:[a-z0-9][a-z0-9-]*$/),
	/** Which adapter ran it: the comparison in step 14 reads this. */
	runtimeAdapter: z.string().min(1),
	workerVersion: z.string().min(1),
	episodes: z.array(Episode).default([]),
});

/** The fields whose change can change a decision - so their change is a new revision. */
/**
 * The fields whose change can change a decision - so their change is a new
 * revision. `draftHash` is here because an approval binds to what would be sent:
 * if the draft changes, the approval is for something else.
 */
export const DECISION_FIELDS = ["options", "status", "approval", "rejected", "reason", "amounts", "draftHash"] as const;

export const BusinessRecordEntry = z.object({
	orgId: z.string().regex(/^org:[a-z0-9][a-z0-9-]*$/),
	taskId: z.string().min(1),
	revision: z.number().int().nonnegative(),
	status: z.string().min(1),
	options: z.array(z.unknown()).default([]),
	rejected: z.array(z.string()).default([]),
	/** Who approved what, and when - part of a decision, so it makes a revision. */
	approval: z.array(z.string()).default([]),
	/** The hash of the draft an approval would bind to. */
	draftHash: z.string().default(""),
	reason: z.string().default(""),
	amounts: z.record(z.string(), z.string()).default({}),
	at: z.string().min(1),
});

export type Episode = z.infer<typeof Episode>;
export type CaseRecord = z.infer<typeof CaseRecord>;
export type BusinessRecordEntry = z.infer<typeof BusinessRecordEntry>;

/**
 * The next revision for a change: one more when a decision field changed,
 * the same when only the presentation did (a summary, a read flag).
 */
export function nextRevision(previous: BusinessRecordEntry, next: Partial<BusinessRecordEntry>): number {
	const changed = DECISION_FIELDS.some((field) => {
		if (!(field in next)) return false;
		return JSON.stringify(previous[field]) !== JSON.stringify(next[field]);
	});
	return changed ? previous.revision + 1 : previous.revision;
}
