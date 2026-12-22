import type { DutyRecord } from "./types.ts";

/**
 * The plain-words read-back is generated from the saved record by code, never
 * by a model, so it cannot drift from what runs. Every field renders exactly
 * once and every predicate is written exactly as stored (design call).
 */

export interface ReadBack {
  /** What she will see, when, for whom, and when it stays quiet. */
  readonly whatItWillDo: string[];
  /** "The worker will not do this itself": approvals, stop, target level. */
  readonly whatItWontDo: string[];
  /** Instructions kept verbatim but not applied. */
  readonly unresolved: string[];
}

function list(items: readonly string[]): string {
  return items.length === 0 ? "none" : items.join(", ");
}

export function renderReadBack(duty: DutyRecord, currentLevel = 0): ReadBack {
  return {
    whatItWillDo: [
      `Duty: ${duty.dutyId} (${duty.name}). Status: ${duty.status}. Version: ${duty.version}.`,
      `Owner: ${duty.ownerId}.`,
      `Sources: ${list(duty.scope.sources)}.`,
      `Suppliers: ${list(duty.scope.suppliers)}.`,
      `Amount limit: ${duty.scope.maxAmountMinor === undefined ? "none" : `${duty.scope.maxAmountMinor} minor units`}.`,
      `Actions: ${list(duty.scope.actions)}.`,
      `Schedule: ${list(duty.schedule)}.`,
      `Events: ${list(duty.events)}.`,
      `Deadline: ${duty.deadline ?? "none"}.`,
    ],
    whatItWontDo: [
      `Approval needed before: ${list(duty.envelope.approvals)}.`,
      `Auto-approve below: ${duty.envelope.autoApproveBelowMinor} minor units.`,
      `Quiet hours: ${duty.envelope.quietHours.start} to ${duty.envelope.quietHours.end}. Urgent payment alerts still reach you.`,
      `Stops when: ${list(duty.envelope.stopConditions)}.`,
      `Target level: ${duty.envelope.targetLevel}.`,
      `Current level: ${currentLevel}.`,
    ],
    unresolved: duty.unresolved.map((note) => `Not applied yet: ${note}`),
  };
}

export function readBackText(duty: DutyRecord, currentLevel = 0): string {
  const back = renderReadBack(duty, currentLevel);
  return [
    "What it will do:",
    ...back.whatItWillDo,
    "What the worker will not do itself:",
    ...back.whatItWontDo,
    ...(back.unresolved.length > 0 ? ["Still unresolved:", ...back.unresolved] : []),
  ].join("\n");
}
