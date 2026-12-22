import type { TenantEnvelope } from "../contracts/tenant-envelope";
import {
	DoorCommand,
	type DoorDecision,
	type IntentRecord,
} from "../contracts/dsor";
import type { BusinessRecordEntry } from "../contracts/case-record";

/**
 * The door, guarded: the one way anything consequential happens.
 *
 * It guarantees, in this order:
 *  1. the tenant comes from identity - a command whose context differs from the
 *     trusted one is refused, whatever its arguments say;
 *  2. it acts once - a replayed command id returns the decision already made;
 *  3. it reloads the business record and refuses a stale revision;
 *  4. it writes the intent before the side effect, so a crash still leaves a trace;
 *  5. a side effect that may or may not have happened is `OUTCOME_UNKNOWN`,
 *     never success and never failure.
 *
 * A policy (the Role Contract's own rules) may refuse or ask for approval; the
 * door never widens it.
 */

export type DoorPolicy = (
	command: DoorCommand,
	record: BusinessRecordEntry,
) => { outcome: "refused" | "needs_approval"; reason: string } | null;

export type DoorDeps = {
	/** The tenant this process is really serving, from identity. */
	trusted: TenantEnvelope;
	recordFor: (orgId: string) => Promise<BusinessRecordEntry>;
	decisionsById: (commandId: string) => Promise<DoorDecision | undefined>;
	saveIntent: (intent: IntentRecord) => Promise<void>;
	saveDecision: (decision: DoorDecision) => Promise<void>;
	sideEffect: (command: DoorCommand) => Promise<void>;
	policy?: DoorPolicy;
	ksorVersions?: string[];
	now?: () => string;
};

export async function act(command: DoorCommand, deps: DoorDeps): Promise<DoorDecision> {
	const now = deps.now ?? (() => new Date().toISOString());
	const parsed = DoorCommand.parse(command);

	// 1. The tenant comes from identity, never from the command's own context.
	if (parsed.context.orgId !== deps.trusted.orgId) {
		const decision: DoorDecision = {
			commandId: parsed.id,
			outcome: "refused",
			reason: "the tenant in the command is not the tenant this process serves",
			ksorVersions: [],
			at: now(),
		};
		await deps.saveDecision(decision);
		return decision;
	}

	// 2. It acts once.
	const before = await deps.decisionsById(parsed.id);
	if (before) return before;

	// 3. Reload the record; a command decided on another revision is stale.
	const record = await deps.recordFor(parsed.context.orgId);
	if (parsed.revision !== record.revision) {
		const decision: DoorDecision = {
			commandId: parsed.id,
			outcome: "refused",
			reason: `stale revision: the command was decided on ${parsed.revision}, the record is at ${record.revision}`,
			ksorVersions: [],
			at: now(),
		};
		await deps.saveDecision(decision);
		return decision;
	}

	// The contract's own rules, never wider than them.
	const ruled = deps.policy?.(parsed, record) ?? null;
	if (ruled) {
		const decision: DoorDecision = {
			commandId: parsed.id,
			outcome: ruled.outcome,
			reason: ruled.reason,
			ksorVersions: deps.ksorVersions ?? [],
			at: now(),
		};
		await deps.saveDecision(decision);
		return decision;
	}

	// 4. Intent first: a crash after this still leaves a trace.
	await deps.saveIntent({
		commandId: parsed.id,
		action: parsed.action,
		orgId: parsed.context.orgId,
		revision: parsed.revision,
		at: now(),
	});

	// 5. The side effect.
	let decision: DoorDecision;
	try {
		await deps.sideEffect(parsed);
		decision = {
			commandId: parsed.id,
			outcome: "allowed",
			reason: `${parsed.action} completed`,
			ksorVersions: deps.ksorVersions ?? [],
			at: now(),
		};
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		const unknown = /timeout|timed out|ETIMEDOUT|no response/i.test(message);
		decision = {
			commandId: parsed.id,
			outcome: unknown ? "OUTCOME_UNKNOWN" : "refused",
			reason: unknown
				? `the provider did not answer: ${message}. The outcome is unknown and must be reconciled, not retried as success`
				: message,
			ksorVersions: [],
			at: now(),
		};
	}
	await deps.saveDecision(decision);
	return decision;
}
