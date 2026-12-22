import type { Duty, Event } from "../contracts/duty";
import { slotEventId } from "../contracts/duty";
import { receive, type IntakeDeps, type IntakeResult } from "../intake/receive";

/**
 * The wake sources, outside the runtime.
 *
 * A wake is only ever a call into intake: a Cron Trigger, a queue message, a
 * Durable Object alarm, an email route. Nothing here starts a run directly -
 * the runtime is woken with a task id, and the task, its duty and its event are
 * in the record.
 */

export type WakeSource = "cron" | "queue" | "alarm" | "email" | "webhook" | "approval";

/** A daily "m h * * *" cron as a time of day. */
export function parseDailyCron(cron: string): { hour: number; minute: number } {
	const [minute, hour] = cron.trim().split(/\s+/);
	const m = Number(minute);
	const h = Number(hour);
	if (!Number.isInteger(m) || !Number.isInteger(h) || m < 0 || m > 59 || h < 0 || h > 23) {
		throw new Error(`not a daily cron: ${cron}`);
	}
	return { hour: h, minute: m };
}

/** The date (YYYY-MM-DD) of a slot, in the company's own offset. */
function dateIn(iso: string, offset: string): string {
	const shifted = new Date(Date.parse(iso) + offsetToMs(offset));
	return shifted.toISOString().slice(0, 10);
}

function offsetToMs(offset: string): number {
	const m = /^([+-])(\d{2}):(\d{2})$/.exec(offset);
	if (!m) return 0;
	const sign = m[1] === "-" ? -1 : 1;
	return sign * (Number(m[2]) * 60 + Number(m[3])) * 60_000;
}

/**
 * The slots a duty missed between `from` and `to`, oldest first, each once.
 * A slot is deterministic, so running it late cannot make a second task.
 */
export function missedSlots(duty: Duty, from: string, to: string, offset = "+05:00"): string[] {
	if (duty.trigger.kind !== "schedule") return [];
	const { hour, minute } = parseDailyCron(duty.trigger.cron);
	const start = Date.parse(from);
	const end = Date.parse(to);
	const slots: string[] = [];
	// Walk day by day in the company's offset, from one day before `from`.
	const firstDay = dateIn(new Date(start - 86_400_000).toISOString(), offset);
	const lastDay = dateIn(new Date(end).toISOString(), offset);
	let day = firstDay;
	for (let guard = 0; guard < 400; guard++) {
		const slotIso = `${day}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00${offset}`;
		const at = Date.parse(slotIso);
		if (at > start && at <= end) slots.push(day);
		if (day === lastDay) break;
		day = new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
	}
	return slots;
}

/** The event a scheduled slot carries: the same id every time for the same slot. */
export function slotEvent(duty: Duty, slot: string, offset = "+05:00"): Event {
	if (duty.trigger.kind !== "schedule") throw new Error(`${duty.id} is not scheduled`);
	const { hour, minute } = parseDailyCron(duty.trigger.cron);
	const at = `${slot}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00${offset}`;
	return {
		source: "cron",
		sender: "cron",
		verified: true,
		company: duty.company,
		eventId: slotEventId(duty.id, slot),
		type: "schedule.tick",
		receivedAt: at,
		occurredAt: at,
		payload: { slot },
	};
}

/**
 * The catch-up pass: every missed slot runs once, marked late.
 * Returns the results, each with the slot it was for.
 */
export async function catchUp(
	duties: readonly Duty[],
	from: string,
	to: string,
	deps: IntakeDeps,
): Promise<Array<{ dutyId: string; slot: string; late: true; result: IntakeResult }>> {
	const out: Array<{ dutyId: string; slot: string; late: true; result: IntakeResult }> = [];
	for (const duty of duties.filter((d) => d.status === "active")) {
		for (const slot of missedSlots(duty, from, to)) {
			const result = await receive(slotEvent(duty, slot), duties, deps);
			out.push({ dutyId: duty.id, slot, late: true, result });
		}
	}
	return out;
}
