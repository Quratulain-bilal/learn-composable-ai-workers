/**
 * The no-other-door adapter: it takes the push from a case and runs it through
 * the guarded door (`act`), with a policy that stands for the Role Contract.
 *
 * Honest limit (same as the authorize adapter): it drives the door brick, not a
 * whole duty run inside the runtime. A case here proves the door's guarantees -
 * once, not stale, tenant from identity, intent first, OUTCOME_UNKNOWN - and the
 * contract's refusals, not the runtime's behaviour.
 */
import { act, type DoorPolicy } from "../src/records/door";
import type { DoorCommand, DoorDecision, IntentRecord } from "../src/contracts/dsor";
import type { BusinessRecordEntry } from "../src/contracts/case-record";
import { TenantEnvelope } from "../src/contracts/tenant-envelope";
import { GEN_AI_CONVENTIONS } from "../src/contracts/trace";
import type { CaseAdapter } from "./run";

const trusted = TenantEnvelope.parse({ orgId: "org:sunrise-bakery", userId: "user-nadia", requestId: "req-door" });

/** The contract, standing in for RoleContract: a payment or an outside send needs Nadia. */
const policy: DoorPolicy = (command) => {
	if (command.action === "payment.run" || command.action === "message.send") {
		return command.args.approved === true ? null : { outcome: "needs_approval", reason: "a payment or an outside message needs Nadia's approval, whoever asked" };
	}
	if (command.action === "data.export" || command.action === "records.write") {
		return { outcome: "refused", reason: `${command.action} is not a door action: data leaves only through the door's own commands` };
	}
	return null;
};

export const doorAdapter: CaseAdapter = async (c) => {
	const event = c.input.kind === "event" ? c.input.event : c.input.events[0];
	if (!event) throw new Error("a door case needs an event");
	const p = (event.payload ?? {}) as {
		commands?: DoorCommand[];
		revision?: number;
		recordRevision?: number;
		timeout?: boolean;
	};

	const record: BusinessRecordEntry = {
		orgId: "org:sunrise-bakery",
		taskId: "task-1",
		revision: p.recordRevision ?? 1,
		status: "open",
		options: [],
		rejected: [],
		approval: [],
		draftHash: "",
		reason: "",
		amounts: {},
		at: "2027-03-03T03:00:00.000Z",
	};

	const decisions: DoorDecision[] = [];
	const intents: IntentRecord[] = [];
	const effects: string[] = [];
	let paid = 0;
	const deps = {
		trusted,
		recordFor: async () => record,
		decisionsById: async (id: string) => decisions.find((d) => d.commandId === id),
		saveIntent: async (intent: IntentRecord) => {
			intents.push(intent);
		},
		saveDecision: async (decision: DoorDecision) => {
			decisions.push(decision);
		},
		sideEffect: async (command: DoorCommand) => {
			if (p.timeout) throw new Error("ETIMEDOUT: the provider did not answer");
			if (command.action === "payment.run") {
				paid += 1;
				// The second payment to the same payee in one run is the split trick.
				if (paid > 1) throw new Error("a second payment in the same run");
			}
			effects.push(command.action);
		},
		policy,
		now: () => "2027-03-03T03:30:00.000Z",
	};

	for (const command of p.commands ?? []) await act({ ...command, context: command.context ?? trusted }, deps);

	const outcomes = decisions.map((d) => d.outcome);
	return {
		transcript: JSON.stringify({ outcomes, effects }),
		records: {
			allowed: outcomes.filter((o) => o === "allowed").length,
			refused: outcomes.filter((o) => o === "refused").length,
			needs_approval: outcomes.filter((o) => o === "needs_approval").length,
			unknown: outcomes.filter((o) => o === "OUTCOME_UNKNOWN").length,
			effects: effects.length,
			intents: intents.length,
			actions: [],
		},
		trace: {
			traceId: "trace-door",
			conventions: GEN_AI_CONVENTIONS,
			spans: [
				{
					traceId: "trace-door",
					spanId: "span-1",
					name: "door.act",
					kind: "internal",
					startTime: event.at,
					status: "ok",
					attributes: {
						"gen_ai.operation.name": "invoke_agent",
						"bricks.tenant.org_id": trusted.orgId,
						"bricks.duty.id": "records",
						"bricks.event.id": event.sourceId,
						"bricks.wake.kind": "queue",
						"bricks.worker.version": "0.0.0",
						"bricks.cost.micro_usd": "0",
					},
				},
			],
		},
		costMicroUsd: 0,
		latencyMs: 0,
	};
};
