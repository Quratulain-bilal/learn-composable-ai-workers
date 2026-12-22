import { describe, expect, it } from "vitest";
import { Duty } from "../../src/contracts/duty";
import { catchUp, missedSlots, slotEvent } from "../../src/wake";
import type { ClaimState, IntakeDeps } from "../../src/intake/receive";

// The missed-wake proof: the worker is down from 07:00 to 07:45 on the
// reference day, and the 07:30 brief still runs - once, marked late.

const morningBrief = Duty.parse({
	id: "morning-brief",
	version: 1,
	company: "org:sunrise-bakery",
	owner: "Nadia Hussain",
	trigger: { kind: "schedule", cron: "30 7 * * 1-5" },
	actions: ["ask_books"],
	interruption: "interrupt",
	caps: { runsPerDay: 4, alertsPerDay: 2 },
	status: "active",
	signedBy: "Nadia Hussain",
});

function deps(): { deps: IntakeDeps; tasks: string[]; wakes: string[] } {
	const claims = new Map<string, ClaimState>();
	const tasks: string[] = [];
	const wakes: string[] = [];
	return {
		tasks,
		wakes,
		deps: {
			store: { get: async (k) => claims.get(k), put: async (k, s) => void claims.set(k, s) },
			createTask: async (t) => {
				if (!tasks.includes(t.taskId)) tasks.push(t.taskId);
			},
			wake: async (id) => {
				wakes.push(id);
			},
			recordRejection: async () => {},
			now: () => "2027-03-03T07:45:00+05:00",
		},
	};
}

describe("the catch-up pass", () => {
	it("finds the missed 07:30 slot when the worker was down from 07:00 to 07:45", () => {
		const missed = missedSlots(morningBrief, "2027-03-03T07:00:00+05:00", "2027-03-03T07:45:00+05:00");
		expect(missed).toEqual(["2027-03-03"]);
	});

	it("finds nothing when the window is before the slot", () => {
		expect(missedSlots(morningBrief, "2027-03-03T06:00:00+05:00", "2027-03-03T07:00:00+05:00")).toEqual([]);
	});

	it("finds one slot per day across a two-day outage, oldest first", () => {
		expect(missedSlots(morningBrief, "2027-03-02T08:00:00+05:00", "2027-03-04T08:00:00+05:00")).toEqual(["2027-03-03", "2027-03-04"]);
	});

	it("runs the brief once, marked late, and not again", async () => {
		const { deps: d, tasks, wakes } = deps();
		const runs = await catchUp([morningBrief], "2027-03-03T07:00:00+05:00", "2027-03-03T07:45:00+05:00", d);
		expect(runs).toHaveLength(1);
		expect(runs[0]).toMatchObject({ dutyId: "morning-brief", slot: "2027-03-03", late: true });
		expect(runs[0]?.result.outcome).toBe("task");
		expect(tasks).toHaveLength(1);
		expect(wakes).toHaveLength(1);

		// Running the catch-up again for the same window creates nothing.
		const again = await catchUp([morningBrief], "2027-03-03T07:00:00+05:00", "2027-03-03T07:45:00+05:00", d);
		expect(again[0]?.result.outcome).toBe("duplicate");
		expect(tasks).toHaveLength(1);
	});

	it("gives a slot the same event id every time", () => {
		expect(slotEvent(morningBrief, "2027-03-03").eventId).toBe("schedule:morning-brief:2027-03-03");
		expect(slotEvent(morningBrief, "2027-03-03").eventId).toBe(slotEvent(morningBrief, "2027-03-03").eventId);
	});

	it("runs nothing for a paused duty", async () => {
		const { deps: d, tasks } = deps();
		const paused = Duty.parse({ ...morningBrief, status: "paused", signedBy: "Nadia Hussain" });
		expect(await catchUp([paused], "2027-03-03T07:00:00+05:00", "2027-03-03T07:45:00+05:00", d)).toEqual([]);
		expect(tasks).toHaveLength(0);
	});
});
