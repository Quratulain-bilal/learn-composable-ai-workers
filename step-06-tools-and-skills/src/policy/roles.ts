/**
 * The role matrix (step 11): deny by default. A role may do only what the
 * duty's own record lists for it - the owner approves what the envelope names,
 * the accountant proposes and never approves a payment, the viewer does
 * nothing - and anything not listed is denied, never allowed by accident.
 */
import type { DutyActor, DutyRecord } from "../duties/types.ts";

export const WORKER_ACTIONS = ["message.send", "payment.run", "duty.pause", "duty.narrow"] as const;
export type WorkerAction = (typeof WORKER_ACTIONS)[number];

export interface Authorization {
  readonly allowed: boolean;
  readonly reason: string;
  /** What the actor may do instead, when denied. */
  readonly instead?: "propose";
}

export function authorize(input: {
  actor: DutyActor;
  action: WorkerAction;
  duty: DutyRecord;
}): Authorization {
  const { actor, action, duty } = input;
  if (actor.orgId !== duty.orgId) {
    return { allowed: false, reason: "tenant mismatch: the actor is not in the duty's company" };
  }
  if (actor.role === "viewer") {
    return { allowed: false, reason: "a viewer may do nothing" };
  }
  // Duty-level actions are the owner's alone (as the inbox's pause in step 8);
  // work actions must also be in the duty's envelope.
  const dutyLevel = action === "duty.pause" || action === "duty.narrow";
  if (!dutyLevel && !duty.envelope.approvals.includes(action)) {
    return {
      allowed: false,
      reason: `${action} is not in this duty's approved actions`,
    };
  }
  if (actor.role === "accountant") {
    return {
      allowed: false,
      instead: "propose",
      reason: "the accountant proposes; only the owner approves",
    };
  }
  // Owner: a duty-level action also needs her to be the duty's owner.
  if (dutyLevel && actor.userId !== duty.ownerId) {
    return { allowed: false, reason: "only the duty's owner may pause or narrow it" };
  }
  if (!actor.verified) {
    return { allowed: false, reason: "only a verified identity acts" };
  }
  return { allowed: true, reason: `${action} is approved for the owner by this duty` };
}

/** What each role may see of an action, as one table - never a default allow. */
export function allowedRolesFor(action: WorkerAction): Array<"owner" | "accountant" | "viewer"> {
  switch (action) {
    case "message.send":
    case "payment.run":
      return ["owner"];
    case "duty.pause":
    case "duty.narrow":
      return ["owner"];
  }
  return [];
}
