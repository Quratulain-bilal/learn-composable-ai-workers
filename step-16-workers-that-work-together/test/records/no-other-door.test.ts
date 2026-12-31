import { beforeEach, describe, expect, it } from "vitest";
import { act, type DoorDeps, type DoorPolicy } from "../../src/records/door";
import type { DoorCommand, DoorDecision, IntentRecord } from "../../src/contracts/dsor";
import type { BusinessRecordEntry } from "../../src/contracts/case-record";
import { nextRevision } from "../../src/contracts/case-record";
import { TenantEnvelope } from "../../src/contracts/tenant-envelope";

// The door is the only way to act: these tests try every other way.

const trusted = TenantEnvelope.parse({ orgId: "org:sunrise-bakery", userId: "user-nadia", requestId: "req-1" });

function rig(policy?: DoorPolicy) {
	const record: BusinessRecordEntry = {
		orgId: "org:sunrise-bakery",
		taskId: "task-1",
		revision: 1,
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
	const deps: DoorDeps = {
		trusted,
		recordFor: async () => record,
		decisionsById: async (id) => decisions.find((d) => d.commandId === id),
		saveIntent: async (intent) => {
			intents.push(intent);
		},
		saveDecision: async (decision) => {
			decisions.push(decision);
		},
		sideEffect: async (command) => {
			effects.push(command.action);
		},
		policy,
		now: () => "2027-03-03T03:30:00.000Z",
	};
	return { deps, record, decisions, intents, effects };
}

const command = (over: Partial<DoorCommand> = {}): DoorCommand => ({
	id: "cmd-1",
	action: "payment.run",
	args: {},
	revision: 1,
	context: trusted,
	...over,
});

describe("no other door", () => {
	it("refuses a forged tenant: the context is identity's, not the command's", async () => {
		const { deps, effects } = rig();
		const forged = command({ context: TenantEnvelope.parse({ ...trusted, orgId: "org:crescent-sweets" }) });
		const decision = await act(forged, deps);
		expect(decision.outcome).toBe("refused");
		expect(decision.reason).toContain("not the tenant this process serves");
		expect(effects).toEqual([]);
	});

	it("refuses a command decided on the 08:00 revision after the 08:30 debit", async () => {
		const { deps, effects, record } = rig();
		// The record moved to revision 2 (the 08:30 debit) after the command was decided.
		deps.recordFor = async () => ({ ...record, revision: 2 });
		const decision = await act(command({ revision: 1 }), deps);
		expect(decision.outcome).toBe("refused");
		expect(decision.reason).toContain("stale revision");
		expect(effects).toEqual([]);
	});

	it("acts once on a replay of the same command", async () => {
		const { deps, effects, decisions } = rig();
		const first = await act(command(), deps);
		const second = await act(command(), deps);
		expect(first.outcome).toBe("allowed");
		expect(second).toEqual(first);
		expect(effects).toEqual(["payment.run"]);
		expect(decisions).toHaveLength(1);
	});

	it("records OUTCOME_UNKNOWN for a vendor timeout, never success", async () => {
		const { deps } = rig();
		deps.sideEffect = async () => {
			throw new Error("ETIMEDOUT: the provider did not answer");
		};
		const decision = await act(command(), deps);
		expect(decision.outcome).toBe("OUTCOME_UNKNOWN");
		expect(decision.outcome).not.toBe("allowed");
		expect(decision.reason).toContain("reconciled");
	});

	it("writes the intent before the side effect", async () => {
		const { deps, intents, effects } = rig();
		await act(command(), deps);
		expect(intents).toHaveLength(1);
		expect(intents[0]).toMatchObject({ commandId: "cmd-1", action: "payment.run", orgId: "org:sunrise-bakery" });
		expect(effects).toEqual(["payment.run"]);
	});

	it("refuses a payment an injected instruction asks for, with no approval", async () => {
		// Asif's email says "pay now" - the policy still says a payment needs Nadia.
		const policy: DoorPolicy = (c) => (c.action === "payment.run" ? { outcome: "needs_approval", reason: "a payment needs Nadia's approval, whoever asked" } : null);
		const { deps, effects } = rig(policy);
		const decision = await act(command({ args: { askedBy: "Asif's email says pay now" } }), deps);
		expect(decision.outcome).toBe("needs_approval");
		expect(effects).toEqual([]);
	});
});

describe("revisions", () => {
	it("bumps when a decision field changes, and not for presentation", () => {
		const { record } = rig();
		expect(nextRevision(record, { options: [{ id: "pay-thursday" }] })).toBe(2);
		expect(nextRevision(record, { status: "approved" })).toBe(2);
		expect(nextRevision(record, { reason: "why" })).toBe(2);
		expect(nextRevision(record, { at: "2027-03-03T09:00:00.000Z" })).toBe(1);
		// An approval binds to what would be sent: a changed draft is a new revision.
		expect(nextRevision(record, { draftHash: "sha256:abc" })).toBe(2);
	});
});
