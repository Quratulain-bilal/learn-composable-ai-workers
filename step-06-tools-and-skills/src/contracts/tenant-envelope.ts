import { z } from "zod";

/**
 * The tenant envelope: who the work is for, on every request, duty run, event
 * and wake.
 *
 * It is built from the verified sign-in, the verified event source or the
 * partner credential - never from model output and never from a tool argument.
 * `orgId` is an org identity (`org:<slug>`); a person is `userId`, a process a
 * `service`.
 */
export const TenantEnvelope = z.object({
	orgId: z.string().regex(/^org:[a-z0-9][a-z0-9-]*$/, "the tenant is org:<slug>"),
	/** The person, when a person is behind the work. */
	userId: z.string().min(1).optional(),
	/** The process or worker identity, when no person is. */
	service: z.string().min(1).optional(),
	/** One id for the whole request, joined to its trace. */
	requestId: z.string().min(1),
	caseId: z.string().min(1).optional(),
	/** On a duty run. */
	dutyId: z.string().min(1).optional(),
	eventId: z.string().min(1).optional(),
});

export type TenantEnvelope = z.infer<typeof TenantEnvelope>;

/**
 * The trusted context: the envelope plus the role the identity was verified to
 * have. Built once per run, then passed, never re-derived from arguments.
 */
export const TrustedContext = TenantEnvelope.extend({
	role: z.enum(["owner", "accountant", "viewer", "worker"]),
	verified: z.boolean(),
});

export type TrustedContext = z.infer<typeof TrustedContext>;
