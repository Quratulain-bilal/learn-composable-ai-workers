import { Event, intakeKey, type Duty } from "../contracts/duty";

/**
 * Intake: the only way a task is created.
 *
 * verify -> normalise -> deduplicate -> one task in the business record ->
 * *then* wake the runtime.
 *
 * The dedupe key is company, duty and event ID, checked **before any model
 * call** (there is no model here at all). The claim has a lease: a crash after
 * the claim and before `done` leaves the event claimable once the lease runs
 * out, and the retry finishes it once because the task id is derived from the
 * key. A redelivery while the lease is live does nothing.
 */

export type ClaimState = {
	status: "processing" | "done";
	at: string;
	/** Only while processing: when another delivery may take it over. */
	leaseUntil?: string;
};

export type EventStore = {
	get: (key: string) => Promise<ClaimState | undefined>;
	put: (key: string, state: ClaimState) => Promise<void>;
};

export type IntakeDeps = {
	store: EventStore;
	/** Idempotent by task id: a retry must not make a second task. */
	createTask: (task: { taskId: string; orgId: string; dutyId: string; eventId: string }) => Promise<void>;
	/** Wake the runtime with the task id - after the task exists. */
	wake: (taskId: string) => Promise<void>;
	/** Record a refused event (a forged sender, a malformed payload). */
	recordRejection: (event: unknown, reason: string) => Promise<void>;
	/** The worker's own clock. The tests pass one in. */
	now: () => string;
	/** How long a claim may be held before another delivery takes over. */
	leaseMs?: number;
};

export type IntakeOutcome = "task" | "duplicate" | "rejected" | "no-duty";

export type IntakeResult = {
	outcome: IntakeOutcome;
	dutyId?: string;
	taskId?: string;
	reason?: string;
	/** True when the task was made by this delivery (not by an earlier one). */
	created?: boolean;
};

/** The task id is derived from the key, so a retry cannot make a second task. */
export function taskIdFor(key: string): string {
	let hash = 2166136261;
	for (const ch of key) {
		hash ^= ch.charCodeAt(0);
		hash = Math.imul(hash, 16777619);
	}
	return `task-${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

/** The duty that wants this event, if any: same company, active, and its trigger matches. */
export function dutyFor(event: Event, duties: readonly Duty[]): Duty | undefined {
	return duties.find(
		(duty) =>
			duty.company === event.company &&
			duty.status === "active" &&
			(duty.trigger.kind === "events"
				? duty.trigger.types.includes(event.type)
				: event.type.startsWith("schedule.")),
	);
}

export async function receive(rawEvent: unknown, duties: readonly Duty[], deps: IntakeDeps): Promise<IntakeResult> {
	const parsed = Event.safeParse(rawEvent);
	if (!parsed.success) {
		await deps.recordRejection(rawEvent, "the event does not fit the event contract");
		return { outcome: "rejected", reason: "malformed payload" };
	}
	const event = parsed.data;

	// The company comes from the verified source. A forged sender is refused
	// and recorded - never silently dropped.
	if (!event.verified) {
		await deps.recordRejection(event, `unverified sender: ${event.sender}`);
		return { outcome: "rejected", reason: "forged sender" };
	}

	const duty = dutyFor(event, duties);
	if (!duty) {
		// Recorded, and no task: a task without a duty is work nobody owns.
		await deps.recordRejection(event, "no active duty wants this event");
		return { outcome: "no-duty" };
	}

	const key = intakeKey(event, duty.id);
	const now = deps.now();
	const existing = await deps.store.get(key);
	if (existing?.status === "done") return { outcome: "duplicate", dutyId: duty.id, taskId: taskIdFor(key) };
	// Compare instants, not strings: the lease is written in UTC and `now` may
	// carry any offset, and "2027-03-03T03:01:05Z" sorts before "…T08:00:05+05:00".
	if (existing?.status === "processing" && Date.parse(existing.leaseUntil ?? "") > Date.parse(now)) {
		// A redelivery while the lease is live does nothing.
		return { outcome: "duplicate", dutyId: duty.id, taskId: taskIdFor(key) };
	}

	// Claim it, with a lease.
	const leaseMs = deps.leaseMs ?? 5 * 60_000;
	await deps.store.put(key, {
		status: "processing",
		at: now,
		leaseUntil: new Date(Date.parse(now) + leaseMs).toISOString(),
	});

	// One task, idempotent by id, then the wake.
	const taskId = taskIdFor(key);
	await deps.createTask({ taskId, orgId: event.company, dutyId: duty.id, eventId: event.eventId });
	await deps.store.put(key, { status: "done", at: now });
	await deps.wake(taskId);

	return { outcome: "task", dutyId: duty.id, taskId, created: true };
}
