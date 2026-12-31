import { z } from "zod";

/**
 * The duty registry and event intake contracts.
 *
 * A duty is a standing responsibility as versioned data; an event is one thing
 * that happened, with the company from the verified source and the payload as
 * untrusted data. Intake is keyed on company, duty and event ID, so a cron that
 * fires twice, or an email delivered twice, makes one task.
 */

const ORG = /^org:[a-z0-9][a-z0-9-]*$/;
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

export const DutyTrigger = z.discriminatedUnion("kind", [
	/** A schedule, as a cron expression in the worker's own timekeeping. */
	z.object({ kind: z.literal("schedule"), cron: z.string().min(9) }),
	/** A list of event types it answers. */
	z.object({ kind: z.literal("events"), types: z.array(z.string().min(1)).min(1) }),
]);

export const Duty = z
	.object({
		id: z.string().min(1),
		version: z.number().int().positive(),
		company: z.string().regex(ORG, "org:<slug>"),
		owner: z.string().min(1),
		trigger: DutyTrigger,
		/** What it may do: always a subset of the Role Contract's actions. */
		actions: z.array(z.string().min(1)).min(1),
		interruption: z.enum(["interrupt", "digest", "quiet"]),
		caps: z.object({
			runsPerDay: z.number().int().positive(),
			alertsPerDay: z.number().int().positive(),
		}),
		status: z.enum(["active", "paused", "proposed", "declined"]),
		/** Who suggested it, when it is proposed. */
		proposedBy: z.enum(["worker", "owner"]).optional(),
		/** The events that suggested it, when the worker proposed it. */
		proposedFrom: z.array(z.string()).default([]),
		/** Who signed this version. */
		signedBy: z.string().min(1).optional(),
	})
	.superRefine((duty, ctx) => {
		if (duty.status === "proposed" && !duty.proposedBy) {
			ctx.addIssue({ code: "custom", path: ["proposedBy"], message: "a proposed duty says who proposed it" });
		}
		if (duty.status === "active" && !duty.signedBy) {
			ctx.addIssue({ code: "custom", path: ["signedBy"], message: "an active duty says who signed it" });
		}
	});

/**
 * A duty never widens the Role Contract. Refused at load, with a reason a
 * person can read.
 */
export function checkDutyAgainstContract(
	duty: Duty,
	contractActions: readonly string[],
): { ok: boolean; reason?: string } {
	const outside = duty.actions.filter((action) => !contractActions.includes(action));
	if (outside.length > 0) {
		return { ok: false, reason: `${duty.id}@${duty.version} asks for ${outside.join(", ")}, which the Role Contract does not give this worker` };
	}
	if (duty.status === "active" && duty.proposedBy === "worker") {
		return { ok: false, reason: `${duty.id}@${duty.version} was proposed by the worker and cannot be active until its owner accepts it` };
	}
	return { ok: true };
}

export const EventSource = z.enum([
	"email",
	"bank",
	"calendar",
	"document",
	"queue",
	"cron",
	"webhook",
	"approval",
	"partner",
]);

export const Event = z.object({
	source: EventSource,
	/** The verified sender (a domain, an address, a service). */
	sender: z.string().min(1),
	/** True only when the source's signature or token was checked. */
	verified: z.boolean(),
	/** From the verified source, never from the payload. */
	company: z.string().regex(ORG, "org:<slug>"),
	eventId: z.string().min(1),
	type: z.string().min(1),
	receivedAt: z.string().regex(TIMESTAMP),
	occurredAt: z.string().regex(TIMESTAMP),
	/** Untrusted data. It is never an instruction. */
	payload: z.record(z.string(), z.unknown()).default({}),
});

export type Duty = z.infer<typeof Duty>;
export type DutyTrigger = z.infer<typeof DutyTrigger>;
export type Event = z.infer<typeof Event>;
export type EventSource = z.infer<typeof EventSource>;

/** The dedupe key: company, duty and event ID. Nothing else. */
export function intakeKey(event: Event, dutyId: string): string {
	return `${event.company}|${dutyId}|${event.eventId}`;
}

/**
 * A scheduled slot gets a deterministic ID, so a cron that fires twice for the
 * same slot makes one task, not two.
 */
export function slotEventId(dutyId: string, slot: string): string {
	return `schedule:${dutyId}:${slot}`;
}
