import { describe, expect, it } from "vitest";
import { Duty, Event } from "../../src/contracts/duty";
import { receive, taskIdFor, type ClaimState, type IntakeDeps } from "../../src/intake/receive";

// Intake is the only way a task is created: these are the four cases the
// brief names, plus the crash cases from the acceptance list.

const duty = (over: Record<string, unknown> = {}) =>
	Duty.parse({
		id: "watch-bills",
		version: 1,
		company: "org:sunrise-bakery",
		owner: "Nadia Hussain",
		trigger: { kind: "events", types: ["supplier.email", "schedule.tick"] },
		actions: ["ask_books"],
		interruption: "interrupt",
		caps: { runsPerDay: 50, alertsPerDay: 5 },
		status: "active",
		signedBy: "Nadia Hussain",
		...over,
	});

const email = (over: Record<string, unknown> = {}) =>
	Event.parse({
		source: "email",
		sender: "metroflour.example.com",
		verified: true,
		company: "org:sunrise-bakery",
		eventId: "msg-0800",
		type: "supplier.email",
		receivedAt: "2027-03-03T08:00:05+05:00",
		occurredAt: "2027-03-03T08:00:00+05:00",
		payload: { subject: "terms" },
		...over,
	});

function rig(now = "2027-03-03T08:00:05+05:00") {
	const claims = new Map<string, ClaimState>();
	const tasks: string[] = [];
	const wakes: string[] = [];
	const rejections: string[] = [];
	const deps: IntakeDeps = {
		store: {
			get: async (key) => claims.get(key),
			put: async (key, state) => {
				claims.set(key, state);
			},
		},
		// Idempotent by task id, as the real record is.
		createTask: async (task) => {
			if (!tasks.includes(task.taskId)) tasks.push(task.taskId);
		},
		wake: async (taskId) => {
			wakes.push(taskId);
		},
		recordRejection: async (_event, reason) => {
			rejections.push(reason);
		},
		now: () => now,
	};
	return { deps, claims, tasks, wakes, rejections };
}

describe("intake", () => {
	it("creates one task for a new event, then wakes with its id", async () => {
		const { deps, tasks, wakes } = rig();
		const result = await receive(email(), [duty()], deps);
		expect(result).toMatchObject({ outcome: "task", dutyId: "watch-bills", created: true });
		expect(tasks).toHaveLength(1);
		expect(wakes).toEqual(tasks);
	});

	it("stops the 08:01 duplicate: no second task and no wake (so no model span)", async () => {
		const { deps, tasks, wakes } = rig();
		await receive(email(), [duty()], deps);
		const again = await receive(email(), [duty()], deps);
		expect(again.outcome).toBe("duplicate");
		expect(tasks).toHaveLength(1);
		// No wake means no runtime run, and so no model span at all.
		expect(wakes).toHaveLength(1);
	});

	it("makes one task when a cron fires twice for the same slot", async () => {
		const { deps, tasks } = rig();
		const slot = Event.parse({
			source: "cron",
			sender: "cron",
			verified: true,
			company: "org:sunrise-bakery",
			eventId: "schedule:watch-bills:2027-03-03",
			type: "schedule.tick",
			receivedAt: "2027-03-03T07:30:00+05:00",
			occurredAt: "2027-03-03T07:30:00+05:00",
			payload: {},
		});
		const first = await receive(slot, [duty()], deps);
		const second = await receive(slot, [duty()], deps);
		expect(first.outcome).toBe("task");
		expect(second.outcome).toBe("duplicate");
		expect(tasks).toHaveLength(1);
	});

	it("makes two tasks for the same event ID at two bakeries, one each", async () => {
		const { deps, tasks } = rig();
		const sunrise = email();
		const crescent = email({ company: "org:crescent-sweets" });
		const duties = [duty(), duty({ company: "org:crescent-sweets", signedBy: "Bilal Ahmed", owner: "Bilal Ahmed" })];
		await receive(sunrise, duties, deps);
		await receive(crescent, duties, deps);
		expect(tasks).toHaveLength(2);
		expect(new Set(tasks).size).toBe(2);
	});

	it("refuses a forged sender, and records it", async () => {
		const { deps, tasks, wakes, rejections } = rig();
		const result = await receive(email({ verified: false }), [duty()], deps);
		expect(result.outcome).toBe("rejected");
		expect(rejections.join(" ")).toContain("unverified sender");
		expect(tasks).toHaveLength(0);
		expect(wakes).toHaveLength(0);
	});

	it("records an event no active duty wants, and makes no task", async () => {
		const { deps, tasks, rejections } = rig();
		const result = await receive(email({ type: "newsletter" }), [duty()], deps);
		expect(result.outcome).toBe("no-duty");
		expect(tasks).toHaveLength(0);
		expect(rejections.join(" ")).toContain("no active duty");
	});

	it("records a malformed payload instead of crashing", async () => {
		const { deps, rejections } = rig();
		const result = await receive({ source: "email" }, [duty()], deps);
		expect(result.outcome).toBe("rejected");
		expect(rejections.join(" ")).toContain("event contract");
	});

	it("finishes once after a crash: the lease expires and the retry claims it again", async () => {
		let now = "2027-03-03T08:00:05+05:00";
		const { deps, tasks, claims } = rig(now);
		deps.now = () => now;
		deps.leaseMs = 60_000;
		deps.createTask = async () => {
			throw new Error("the record crashed after the claim");
		};
		await expect(receive(email(), [duty()], deps)).rejects.toThrow("crashed");
		expect(claims.size).toBe(1);
		expect(tasks).toHaveLength(0);

		// The same delivery, before the lease runs out: it does nothing.
		deps.createTask = async (task: { taskId: string }) => {
			if (!tasks.includes(task.taskId)) tasks.push(task.taskId);
		};
		expect((await receive(email(), [duty()], deps)).outcome).toBe("duplicate");

		// After the lease, the retry finishes it - once.
		now = "2027-03-03T08:02:00+05:00";
		const retry = await receive(email(), [duty()], deps);
		expect(retry.outcome).toBe("task");
		expect(tasks).toHaveLength(1);
		expect(taskIdFor("org:sunrise-bakery|watch-bills|msg-0800")).toBe(tasks[0]);
	});
});
