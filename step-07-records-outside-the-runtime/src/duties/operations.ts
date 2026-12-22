import { z } from "zod";
import {
  diffAuthority,
  looseningFields,
  overallVerdict,
  type AuthorityDiff,
  type Tightness,
} from "./authority.ts";
import { renderReadBack, type ReadBack } from "./read-back.ts";
import {
  DutyLevel,
  DutyRecord,
  QuietHours,
  assertOrg,
  type DutyActor,
  type DutyChange,
  type DutyProposal,
  type DutyRecord as Duty,
  type LooseningCeiling,
} from "./types.ts";
import type { DutyStore } from "./store.ts";

/**
 * The duty operations. A model may parse an instruction into a proposal, but
 * only the owner's verified identity applies it; the accountant may propose,
 * never apply. Every change is a new version.
 */

export interface LooseningEndorsement {
  readonly by: string;
  readonly fields: readonly string[];
  readonly at: string;
}

export interface DutyOperationResult {
  readonly applied: boolean;
  readonly duty?: Duty;
  readonly candidate?: Duty;
  readonly reason: string;
  readonly diff: AuthorityDiff[];
  readonly verdict: Tightness;
  readonly readBack?: ReadBack;
  readonly warnings: string[];
  readonly needsChoice?: "apply-mapped" | "hold-until-resolved";
}

const StringList = z.array(z.string().min(1));
const ActionList = z.array(z.enum(["read", "draft", "prepare", "send", "pay"]));

function parseValue(field: DutyChange["field"], value: unknown): unknown {
  switch (field) {
    case "name":
      return z.string().min(1).parse(value);
    case "scope.sources":
    case "scope.suppliers":
    case "schedule":
    case "events":
    case "envelope.approvals":
    case "envelope.stopConditions":
      return StringList.parse(value);
    case "scope.actions":
      return ActionList.parse(value);
    case "scope.maxAmountMinor":
      return value === null ? undefined : z.int().nonnegative().parse(value);
    case "deadline":
      return value === null ? undefined : z.string().min(1).parse(value);
    case "envelope.autoApproveBelowMinor":
      return z.int().nonnegative().parse(value);
    case "envelope.quietHours":
      return QuietHours.parse(value);
    case "envelope.targetLevel":
      return DutyLevel.parse(value);
  }
}

/** Apply a structured proposal; the result is validated as a whole DutyRecord. */
export function applyChanges(current: Duty, changes: readonly DutyChange[], at: string): Duty {
  let next: Duty = structuredClone(current);
  for (const change of changes) {
    const value = parseValue(change.field, change.value);
    switch (change.field) {
      case "name":
        next = { ...next, name: value as string };
        break;
      case "scope.sources":
        next = { ...next, scope: { ...next.scope, sources: value as string[] } };
        break;
      case "scope.suppliers":
        next = { ...next, scope: { ...next.scope, suppliers: value as string[] } };
        break;
      case "scope.maxAmountMinor":
        next = { ...next, scope: { ...next.scope, maxAmountMinor: value as number | undefined } };
        break;
      case "scope.actions":
        next = { ...next, scope: { ...next.scope, actions: value as Duty["scope"]["actions"] } };
        break;
      case "schedule":
        next = { ...next, schedule: value as string[] };
        break;
      case "events":
        next = { ...next, events: value as string[] };
        break;
      case "deadline":
        next = { ...next, deadline: value as string | undefined };
        break;
      case "envelope.approvals":
        next = { ...next, envelope: { ...next.envelope, approvals: value as string[] } };
        break;
      case "envelope.autoApproveBelowMinor":
        next = {
          ...next,
          envelope: { ...next.envelope, autoApproveBelowMinor: value as number },
        };
        break;
      case "envelope.quietHours":
        next = { ...next, envelope: { ...next.envelope, quietHours: value as Duty["envelope"]["quietHours"] } };
        break;
      case "envelope.stopConditions":
        next = { ...next, envelope: { ...next.envelope, stopConditions: value as string[] } };
        break;
      case "envelope.targetLevel":
        next = { ...next, envelope: { ...next.envelope, targetLevel: value as number } };
        break;
    }
  }
  return DutyRecord.parse({ ...next, version: current.version + 1, updatedAt: at });
}

function gapWarnings(before: Duty, after: Duty, notes: readonly string[]): string[] {
  const removed = before.scope.suppliers.filter((supplier) => !after.scope.suppliers.includes(supplier));
  return removed
    .filter((supplier) => notes.some((note) => note.toLowerCase().includes(supplier.toLowerCase())))
    .map((supplier) => `${supplier} will be watched by nobody until the note about it is resolved.`);
}

function ownerMayApply(actor: DutyActor, duty: Duty): string | null {
  if (actor.role !== "owner") return "Only the duty's owner may apply a change; the accountant may propose.";
  if (actor.userId !== duty.ownerId) return "Only this duty's owner may apply a change.";
  return null;
}

/**
 * Apply a proposed change. Tightening applies; loosening needs the accountant's
 * ceiling (for auto-approval) or explicit endorsement, and the owner still applies.
 */
export async function changeDuty(input: {
  current: Duty;
  proposal: DutyProposal;
  actor: DutyActor;
  store: DutyStore;
  at: string;
  ceiling?: LooseningCeiling;
  endorsement?: LooseningEndorsement;
  currentLevel?: number;
  mode?: "apply-mapped" | "hold-until-resolved";
}): Promise<DutyOperationResult> {
  assertOrg(input.actor.orgId);
  if (input.actor.orgId !== input.current.orgId) {
    throw new Error("the actor's tenant does not match the duty's tenant");
  }

  const candidate = applyChanges(input.current, input.proposal.changes, input.at);
  candidate.unresolved = [...input.current.unresolved, ...input.proposal.unmapped];
  const diff = diffAuthority(input.current, candidate);
  const verdict = overallVerdict(diff);
  const readBack = renderReadBack(candidate, input.currentLevel ?? 0);
  const warnings = gapWarnings(input.current, candidate, input.proposal.unmapped);

  const base = { diff, verdict, readBack, warnings, candidate };

  if (input.actor.role === "accountant" || input.actor.role === "viewer") {
    return { applied: false, ...base, reason: "The accountant may propose, not apply; only the owner applies." };
  }
  const refusal = ownerMayApply(input.actor, input.current);
  if (refusal) return { applied: false, ...base, reason: refusal };

  if (input.proposal.unmapped.length > 0 && !input.mode) {
    return {
      applied: false,
      ...base,
      reason: "Part of the instruction is unresolved. Choose whether the mapped part applies now or waits.",
      needsChoice: "apply-mapped",
    };
  }
  if (input.mode === "hold-until-resolved" && input.proposal.unmapped.length > 0) {
    return {
      applied: false,
      ...base,
      reason: "Held until the unresolved note is clarified; nothing was applied.",
    };
  }

  const loosening = looseningFields(diff);
  if (loosening.length > 0) {
    const ceiling = input.ceiling && input.ceiling.orgId === input.current.orgId &&
      input.ceiling.dutyId === input.current.dutyId
      ? input.ceiling
      : undefined;
    const endorsed = new Set(input.endorsement?.fields ?? []);
    for (const entry of loosening) {
      if (entry.field === "envelope.autoApproveBelowMinor") {
        const value = candidate.envelope.autoApproveBelowMinor;
        if (ceiling && value <= ceiling.autoApproveCeilingMinor) continue;
        if (ceiling && ceiling.endorsedAboveMinor !== undefined && value <= ceiling.endorsedAboveMinor && endorsed.has(entry.field)) continue;
        return {
          applied: false,
          ...base,
          reason:
            `This loosens ${entry.field} beyond the accountant's ceiling (${ceiling?.autoApproveCeilingMinor ?? 0}). ` +
            "The accountant must endorse it first; the owner still applies it.",
        };
      }
      if (!endorsed.has(entry.field)) {
        return {
          applied: false,
          ...base,
          reason:
            `This loosens ${entry.field}. The accountant must endorse that field first; the owner still applies it.`,
        };
      }
    }
  }

  return { applied: true, duty: await input.store.put(candidate), ...base, reason: "Applied as a new version." };
}

async function ownerOnly(input: {
  duty: Duty;
  actor: DutyActor;
  store: DutyStore;
  at: string;
  change: (duty: Duty) => Duty;
  what: string;
}): Promise<DutyOperationResult> {
  assertOrg(input.actor.orgId);
  if (input.actor.orgId !== input.duty.orgId) throw new Error("tenant mismatch");
  const diff = diffAuthority(input.duty, input.duty);
  const refusal =
    input.actor.role !== "owner" || input.actor.userId !== input.duty.ownerId
      ? "Only the duty's owner, by verified identity, may do this."
      : null;
  if (refusal) {
    return { applied: false, reason: refusal, diff, verdict: "same", warnings: [] };
  }
  const next = DutyRecord.parse({ ...input.change(input.duty), version: input.duty.version + 1, updatedAt: input.at });
  await input.store.put(next);
  return {
    applied: true,
    duty: next,
    reason: `${input.what} as version ${next.version}.`,
    diff,
    verdict: "same",
    readBack: renderReadBack(next),
    warnings: [],
  };
}

export function activateDuty(input: { duty: Duty; actor: DutyActor; store: DutyStore; at: string }) {
  return ownerOnly({
    ...input,
    what: "Activated",
    change: (duty) => ({ ...duty, status: "active" }),
  });
}

export function pauseDuty(input: { duty: Duty; actor: DutyActor; store: DutyStore; at: string }) {
  return ownerOnly({ ...input, what: "Paused", change: (duty) => ({ ...duty, status: "paused" }) });
}

export function cancelDuty(input: { duty: Duty; actor: DutyActor; store: DutyStore; at: string }) {
  return ownerOnly({ ...input, what: "Cancelled", change: (duty) => ({ ...duty, status: "cancelled" }) });
}

/** Accept a proposed duty: only the owner, and it starts at level 1. */
export function acceptProposal(input: { duty: Duty; actor: DutyActor; store: DutyStore; at: string }) {
  return ownerOnly({
    ...input,
    what: "Accepted the proposal",
    change: (duty) => ({
      ...duty,
      status: "active",
      envelope: { ...duty.envelope, targetLevel: Math.max(1, duty.envelope.targetLevel) },
    }),
  });
}

/** Decline a proposal; discovery will not raise it again before `until`. */
export function declineProposal(input: {
  duty: Duty;
  actor: DutyActor;
  store: DutyStore;
  until: string;
  at: string;
}) {
  return ownerOnly({
    ...input,
    what: `Declined until ${input.until}`,
    change: (duty) => ({ ...duty, declinedUntil: input.until }),
  });
}

export interface DutyTask {
  readonly taskId: string;
  readonly dutyId: string;
  readonly dutyVersion: number;
  readonly eventId: string;
}

/**
 * A task carries the duty version it started under. A paused, cancelled or
 * proposed duty creates no task at all.
 */
export function taskForEvent(input: { duty: Duty; eventId: string; at: string }): {
  created: boolean;
  reason: string;
  task?: DutyTask;
} {
  if (input.duty.status !== "active") {
    return { created: false, reason: `the duty is ${input.duty.status}, so nothing runs for it` };
  }
  return {
    created: true,
    reason: "the duty is active",
    task: {
      taskId: `task:${input.duty.dutyId}:${input.eventId}`,
      dutyId: input.duty.dutyId,
      dutyVersion: input.duty.version,
      eventId: input.eventId,
    },
  };
}
