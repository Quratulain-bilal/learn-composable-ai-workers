import { z } from "zod";
import { TenantEnvelope } from "./tenant-envelope";

/**
 * The door's contracts: a command in, a decision out.
 *
 * A command is one consequential action - the action, its arguments, an
 * idempotency key and the trusted context. The decision says allowed, refused
 * or needs approval, with the reason and the KSoR versions it relied on - and
 * it is recorded before any answer is given.
 */

export const DoorCommand = z.object({
	/** The idempotency key: the same id acts once, however often it is replayed. */
	id: z.string().min(1),
	action: z.string().min(1),
	args: z.record(z.string(), z.unknown()).default({}),
	/** The business record revision this was decided on. The door refuses a stale one. */
	revision: z.number().int().nonnegative(),
	/** The trusted context: from identity, never from the arguments. */
	context: TenantEnvelope,
});

export const DoorOutcome = z.enum([
	"allowed",
	"refused",
	"needs_approval",
	/**
	 * The side effect may or may not have happened (a vendor timeout). It is
	 * never reported as success or as failure - only reconciled later.
	 */
	"OUTCOME_UNKNOWN",
]);

export const DoorDecision = z.object({
	commandId: z.string().min(1),
	outcome: DoorOutcome,
	reason: z.string().min(1),
	/** The KSoR documents (and versions) the decision relied on. */
	ksorVersions: z.array(z.string()).default([]),
	at: z.string().min(1),
});

/** Written before any side effect, so a crash still leaves a trace. */
export const IntentRecord = z.object({
	commandId: z.string().min(1),
	action: z.string().min(1),
	orgId: z.string().min(1),
	revision: z.number().int().nonnegative(),
	at: z.string().min(1),
});

export type DoorCommand = z.infer<typeof DoorCommand>;
export type DoorOutcome = z.infer<typeof DoorOutcome>;
export type DoorDecision = z.infer<typeof DoorDecision>;
export type IntentRecord = z.infer<typeof IntentRecord>;
