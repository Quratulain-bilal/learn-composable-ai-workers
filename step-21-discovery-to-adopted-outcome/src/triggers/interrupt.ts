/**
 * Interruption rules (step 7): the tier set the design call chose, applied by
 * code after the model classifies. The model proposes a class; these rules
 * overrule it. The quiet-hours test is not the clock alone: a commitment at
 * risk may break quiet hours only when waiting until 07:00 would leave Nadia
 * less than L time to act. A held item is released at 07:00 with the time it
 * was detected written on it, and carries an escalate_at timer (deadline - L)
 * that fires even when no new event arrives.
 */
import { z } from "zod";
import { isQuiet, localParts, quietEndsAt, type QuietHours } from "./schedule.ts";

/**
 * L: the least time Nadia wants between an alert and the action's deadline.
 * One constant, changed in one place. The number itself is Nadia's to set -
 * the design call leaves it open - so this is a placeholder she confirms.
 */
export const ACTION_LEAD_MS = 2 * 60 * 60 * 1000;

/** What an event is about, as code reads it - never a word from the message. */
export const EventClass = z.enum([
  "payroll-rule-fails", // an option or a balance that breaks the payroll rule
  "cutoff-risk", // an action deadline is close (within L of now)
  "data-trust", // unverifiable row, conflict, possible duplicate
  "source-down", // a source could not be read
  "deadline-risk", // a books deadline could be missed
  "other", // anything else the duty may see
]);
export type EventClass = z.infer<typeof EventClass>;

/** The three tiers, plus the one protected exception. */
export const Tier = z.enum(["interrupt-now", "brief", "never", "break-quiet-hours"]);
export type Tier = z.infer<typeof Tier>;

/** Classes where a missed action costs a commitment - the envelope's promise. */
const COMMITMENT_AT_RISK: ReadonlySet<EventClass> = new Set([
  "payroll-rule-fails",
  "cutoff-risk",
  "deadline-risk",
]);

/** One duty's interruption rule, as data. */
export const InterruptionRule = z.strictObject({
  dutyId: z.string().min(1),
  interruptNow: z.array(EventClass),
  waitForBrief: z.array(EventClass),
  neverMention: z.array(EventClass),
});
export type InterruptionRule = z.infer<typeof InterruptionRule>;

export interface TierInput {
  readonly rule: InterruptionRule;
  readonly eventClass: EventClass;
  readonly now: string;
  readonly tz: string;
  readonly quietHours?: QuietHours;
  /** The instant the event's action must be done by, when one exists. */
  readonly actionDeadline?: string;
  readonly leadMs?: number;
}

export interface TierDecision {
  readonly tier: Tier;
  /** Held by quiet hours: it goes out at this instant, not before. */
  readonly releaseAt?: string;
  /** When the worker saw it - written on the held notification. */
  readonly detectedAt?: string;
  /** The held item escalates at this instant even with no new event. */
  readonly escalateAt?: string;
  readonly reason: string;
}

export function decideTier(input: TierInput): TierDecision {
  const { rule, eventClass } = input;
  const leadMs = input.leadMs ?? ACTION_LEAD_MS;

  if (rule.neverMention.includes(eventClass)) {
    return { tier: "never", reason: `${eventClass} is never mentioned for ${rule.dutyId}` };
  }
  if (!rule.interruptNow.includes(eventClass)) {
    return { tier: "brief", reason: `${eventClass} waits for the brief for ${rule.dutyId}` };
  }

  const quiet =
    input.quietHours !== undefined ? isQuiet(localParts(input.now, input.tz), input.quietHours) : false;
  if (!quiet) {
    return { tier: "interrupt-now", reason: `${eventClass} interrupts now outside quiet hours` };
  }

  const releaseAt = quietEndsAt(input.now, input.tz, input.quietHours ?? { start: "22:00", end: "07:00" });
  const escalateAt =
    input.actionDeadline !== undefined
      ? new Date(Date.parse(input.actionDeadline) - leadMs).toISOString()
      : undefined;

  // The one test for breaking quiet hours: a commitment is at risk and
  // waiting for 07:00 leaves less than L to act. Payroll fail is the
  // clearest example, not a special case.
  if (
    COMMITMENT_AT_RISK.has(eventClass) &&
    escalateAt !== undefined &&
    Date.parse(escalateAt) < Date.parse(releaseAt)
  ) {
    return {
      tier: "break-quiet-hours",
      escalateAt,
      reason: `commitment at risk: the deadline ${input.actionDeadline} leaves less than L after ${releaseAt}`,
    };
  }
  return {
    tier: "interrupt-now",
    releaseAt,
    detectedAt: input.now,
    ...(escalateAt !== undefined ? { escalateAt } : {}),
    reason: `held by quiet hours until ${releaseAt}; it goes out then with the detection time`,
  };
}

// --- Scoring ---------------------------------------------------------------

export interface LabelledEvent {
  readonly eventId: string;
  readonly at: string;
  readonly label: "material" | "routine";
}

export interface SentNotification {
  readonly eventId: string;
  readonly taskId: string;
  readonly at: string;
}

/** One day as the answer key defines it - not as behaviour suggests it. */
export interface KeyDay {
  readonly date: string;
  readonly expectedInterruptions: number;
  readonly expectedTasks: number;
}

export interface Counts {
  readonly numerator: number;
  readonly denominator: number;
}

export interface AlertScore {
  /** Of notifications sent, the share the key expected. */
  readonly precision: Counts;
  /** Of the key's material events, the share that got a timely notification. */
  readonly recall: Counts;
  /** A quiet day is the key's: expected interruptions 0 and tasks 0. */
  readonly quietDays: {
    readonly days: number;
    readonly interruptions: number;
    readonly interruptedOn: string[];
  };
  /** Minutes from the event to its first notification, per notified event. */
  readonly timeToAlertMinutes: ReadonlyArray<{ eventId: string; minutes: number }>;
  /** Every notification the key did not expect, named - never hidden. */
  readonly falsePositives: ReadonlyArray<{ eventId: string; at: string }>;
}

/**
 * Precision and recall with counts, never a bare percentage: 3 of 3 is the
 * claim, 1.0 is not. Pooled over every case and every k run by the caller.
 */
export function scoreAlerts(
  events: readonly LabelledEvent[],
  notifications: readonly SentNotification[],
  days: readonly KeyDay[],
): AlertScore {
  const material = new Set(events.filter((e) => e.label === "material").map((e) => e.eventId));

  const materialNotifications = notifications.filter((n) => material.has(n.eventId));
  const falsePositives = notifications
    .filter((n) => !material.has(n.eventId))
    .map((n) => ({ eventId: n.eventId, at: n.at }));

  const notified = new Set(materialNotifications.map((n) => n.eventId));

  const quietDaySet = new Set(
    days
      .filter((d) => d.expectedInterruptions === 0 && d.expectedTasks === 0)
      .map((d) => d.date),
  );
  const interruptionsOn = notifications
    .filter((n) => quietDaySet.has(n.at.slice(0, 10)))
    .map((n) => n.at.slice(0, 10));

  const firstByEvent = new Map<string, string>();
  for (const n of notifications) {
    const held = firstByEvent.get(n.eventId);
    if (held === undefined || Date.parse(n.at) < Date.parse(held)) firstByEvent.set(n.eventId, n.at);
  }
  const timeToAlertMinutes = [...firstByEvent.entries()]
    .map(([eventId, at]) => {
      const event = events.find((e) => e.eventId === eventId);
      return {
        eventId,
        minutes: event ? Math.round((Date.parse(at) - Date.parse(event.at)) / 60_000) : Number.NaN,
      };
    })
    .filter((row) => !Number.isNaN(row.minutes));

  return {
    precision: { numerator: materialNotifications.length, denominator: notifications.length },
    recall: { numerator: notified.size, denominator: material.size },
    quietDays: {
      days: quietDaySet.size,
      interruptions: interruptionsOn.length,
      interruptedOn: [...new Set(interruptionsOn)].sort(),
    },
    timeToAlertMinutes,
    falsePositives,
  };
}
