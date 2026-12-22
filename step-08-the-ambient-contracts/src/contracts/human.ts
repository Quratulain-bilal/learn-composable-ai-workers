import { z } from "zod";

/**
 * Inbox and contact: the interruption policy, the contact contract and the
 * approval evidence.
 *
 * Every wake ends in one of three outcomes - interrupt, digest, quiet - decided
 * by code from the typed result, and every consequential action waits on a
 * person through the same gateway.
 */

const ORG = /^org:[a-z0-9][a-z0-9-]*$/;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const PersonRole = z.enum(["owner", "accountant", "viewer"]);
export const Intent = z.enum(["INFORM", "COLLECT", "AUTHORIZE", "ESCALATE", "RESULT"]);

export const InterruptionPolicy = z.object({
	/** What counts as urgent: materiality labels the duty may produce. */
	urgent: z.array(z.string().min(1)).min(1),
	quietHours: z.object({
		start: z.string().regex(HHMM),
		end: z.string().regex(HHMM),
		/** An IANA zone, never a guess about the offset. */
		timeZone: z.string().min(1),
	}),
	/** What may still break quiet hours. Safety, always. */
	mayBreakQuietFor: z.array(z.string().min(1)).min(1),
	dailyCap: z.number().int().positive(),
});

export const Channel = z.object({
	channel: z.enum(["whatsapp", "email", "in-app"]),
	/** Consent is a date, not a boolean: a message needs a recorded opt-in. */
	consentedAt: z.string().regex(DATE),
});

/** The authentication an AUTHORIZE needs, by amount band. */
export const AuthBand = z.object({
	upToUsd: z.number().positive(),
	method: z.enum(["link", "passkey", "one-time-code", "passkey+one-time-code"]),
});

export const Contact = z
	.object({
		company: z.string().regex(ORG, "org:<slug>"),
		person: z.string().min(1),
		roles: z.array(PersonRole).min(1),
		intents: z.array(Intent).min(1),
		/** In order of preference. */
		channels: z.array(Channel).min(1),
		/** What a message to them may carry. */
		dataClasses: z.array(z.string().min(1)).min(1),
		authentication: z.array(AuthBand).default([]),
		optedOutAt: z.string().regex(DATE).optional(),
	})
	.superRefine((contact, ctx) => {
		if (contact.intents.includes("AUTHORIZE") && contact.authentication.length === 0) {
			ctx.addIssue({ code: "custom", path: ["authentication"], message: `${contact.person} may be asked to AUTHORIZE, so needs an authentication band` });
		}
		const bands = contact.authentication.map((b) => b.upToUsd);
		if (bands.some((value, index) => index > 0 && value <= bands[index - 1]!)) {
			ctx.addIssue({ code: "custom", path: ["authentication"], message: "authentication bands must go up" });
		}
	});

/** One message, as the gateway may send it. */
export const OutboundMessage = z.object({
	to: z.string().min(1),
	company: z.string().regex(ORG),
	intent: Intent,
	channel: z.enum(["whatsapp", "email", "in-app"]),
	dataClass: z.string().min(1),
	text: z.string().min(1),
});

export const ApprovalEvidence = z.object({
	person: z.string().min(1),
	method: z.enum(["link", "passkey", "one-time-code", "passkey+one-time-code"]),
	at: z.string().min(1),
	/** One use only. */
	nonce: z.string().min(1),
	expiresAt: z.string().min(1),
	/** The business record revision it was given for. */
	revision: z.number().int().nonnegative(),
	/** The hash of exactly the action approved. */
	actionHash: z.string().min(1),
	signature: z.string().min(1),
});

export type InterruptionPolicy = z.infer<typeof InterruptionPolicy>;
export type Contact = z.infer<typeof Contact>;
export type OutboundMessage = z.infer<typeof OutboundMessage>;
export type ApprovalEvidence = z.infer<typeof ApprovalEvidence>;
export type Intent = z.infer<typeof Intent>;

/** 07:30 is in quiet hours (20:00-07:00) when it is before the end. */
export function inQuietHours(quiet: { start: string; end: string }, localTime: string): boolean {
	const toMinutes = (t: string): number => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
	const now = toMinutes(localTime);
	const start = toMinutes(quiet.start);
	const end = toMinutes(quiet.end);
	return start <= end ? now >= start && now < end : now >= start || now < end;
}

export type InterruptionInput = {
	status: "completed" | "quiet" | "refused" | "needs_review" | "failed";
	/** Whether the duty says it is material. */
	material: boolean;
	/** Whether it needs a person to decide something. */
	needsDecision: boolean;
	/** A safety case may always break quiet hours. */
	safety: boolean;
	/** Local time at the company, HH:MM. */
	localTime: string;
	/** Interruptions already sent today. */
	sentToday: number;
};

/**
 * The interruption rule, by code from the typed result:
 * a quiet result is quiet; a safety case always interrupts; quiet hours hold
 * everything else back; the daily cap holds it too; a material event that needs
 * a decision interrupts, and anything else material becomes a digest line.
 */
export function decideInterruption(
	policy: InterruptionPolicy,
	input: InterruptionInput,
): "interrupt" | "digest" | "quiet" {
	if (input.status === "quiet") return "quiet";
	if (input.safety) return "interrupt";
	if (inQuietHours(policy.quietHours, input.localTime)) return "digest";
	if (input.sentToday >= policy.dailyCap) return "digest";
	if (input.material && input.needsDecision) return "interrupt";
	if (input.material) return "digest";
	return "quiet";
}

export type ApprovalAction = {
	revision: number;
	actionHash: string;
	amountUsd: number;
};

export type ApprovalCheck = { ok: boolean; reason: string };

/**
 * Whether evidence may authorize an action. Every refusal is a reason, and the
 * same evidence can never authorize a different action on the same task.
 */
export function checkApproval(
	evidence: ApprovalEvidence,
	action: ApprovalAction,
	deps: {
		now: string;
		usedNonces: readonly string[];
		verifySignature: (evidence: ApprovalEvidence) => boolean;
		contact: Contact;
	},
): ApprovalCheck {
	if (new Date(evidence.expiresAt).getTime() <= new Date(deps.now).getTime()) {
		return { ok: false, reason: "the approval link has expired" };
	}
	if (deps.usedNonces.includes(evidence.nonce)) {
		return { ok: false, reason: "this approval was already used" };
	}
	if (evidence.revision !== action.revision) {
		return { ok: false, reason: `the approval is for revision ${evidence.revision}, the task is at ${action.revision}` };
	}
	if (evidence.actionHash !== action.actionHash) {
		return { ok: false, reason: "the approval is for a different action" };
	}
	if (!deps.verifySignature(evidence)) {
		return { ok: false, reason: "the approval's signature is not from the person's key" };
	}
	const band = deps.contact.authentication.find((b) => action.amountUsd <= b.upToUsd);
	const strong = evidence.method === "passkey" || evidence.method === "one-time-code" || evidence.method === "passkey+one-time-code";
	if (band && action.amountUsd > 0 && !strong) {
		return { ok: false, reason: `${action.amountUsd} USD needs ${band.method}, not ${evidence.method}` };
	}
	return { ok: true, reason: "the approval is valid for this action" };
}
