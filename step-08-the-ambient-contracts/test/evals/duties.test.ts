import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import {
  acceptProposal,
  activateDuty,
  cancelDuty,
  changeDuty,
  declineProposal,
  DEFAULT_THRESHOLDS,
  discover,
  DutyActor,
  DutyEvent,
  DutyProposal,
  DutyRecord,
  LooseningCeiling,
  MemoryDutyStore,
  pauseDuty,
  readBackText,
  renderReadBack,
  taskForEvent,
  type DutyRecord as Duty,
} from "../../src/duties/index.ts";

// The duties suite: every case is scored by code, no model and no key.

const loaded = import.meta.glob("../../evals/cases/duties/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

interface Case {
  id: string;
  kind: string;
  duty?: Record<string, unknown>;
  actor?: Record<string, unknown>;
  proposal?: unknown;
  ceiling?: Record<string, unknown>;
  endorsement?: Record<string, unknown>;
  mode?: "apply-mapped" | "hold-until-resolved";
  op?: string;
  eventId?: string;
  until?: string;
  currentLevel?: number;
  events?: Array<Record<string, unknown>>;
  thresholds?: { unansweredQuestionDays: number; patternMonths: number };
  now?: string;
  declined?: Array<{ key: string; until: string }>;
  expect: Record<string, unknown>;
}

const suite = parse(Object.values(loaded)[0] ?? "") as { tenant: string; cases: Case[] };
const TENANT = suite.tenant;
const AT = "2027-03-03T09:00:00+05:00";

function deepMerge(base: unknown, patch: unknown): unknown {
  if (patch === null || typeof patch !== "object" || Array.isArray(patch)) return patch;
  const baseObject =
    base && typeof base === "object" && !Array.isArray(base)
      ? (base as Record<string, unknown>)
      : {};
  const result: Record<string, unknown> = { ...baseObject };
  for (const [key, value] of Object.entries(patch as Record<string, unknown>)) {
    result[key] = key in result ? deepMerge(result[key], value) : value;
  }
  return result;
}

function baseDuty(): Record<string, unknown> {
  return {
    orgId: TENANT,
    dutyId: "watch-bills",
    name: "Watch my bills",
    version: 1,
    status: "active",
    ownerId: "user-nadia",
    scope: {
      sources: ["mail/sunrise"],
      suppliers: ["Metro Flour", "Gulf Pack"],
      maxAmountMinor: 5000000,
      actions: ["read", "draft"],
    },
    schedule: ["0 8 * * *"],
    events: ["supplier-email"],
    deadline: "2027-03-05",
    envelope: {
      approvals: ["payment.run", "message.send"],
      autoApproveBelowMinor: 0,
      quietHours: { start: "22:00", end: "07:00" },
      stopConditions: ["owner.cancel"],
      targetLevel: 1,
    },
    evidence: [],
    unresolved: [],
    createdAt: "2027-03-01T00:00:00Z",
    updatedAt: "2027-03-01T00:00:00Z",
  };
}

function dutyOf(patch?: Record<string, unknown>): Duty {
  return DutyRecord.parse(deepMerge(baseDuty(), patch ?? {}));
}

function actorOf(patch?: Record<string, unknown>): DutyActor {
  return DutyActor.parse({
    orgId: TENANT,
    userId: "user-nadia",
    role: "owner",
    verified: true,
    ...(patch ?? {}),
  });
}

async function run(c: Case): Promise<void> {
  const expected = c.expect;
  switch (c.kind) {
    case "read-back": {
      const duty = dutyOf(c.duty);
      const back = renderReadBack(duty, c.currentLevel ?? 0);
      const all = readBackText(duty, c.currentLevel ?? 0);
      for (const exact of (expected.readBackExact as string[] | undefined) ?? []) {
        expect(all).toContain(exact);
      }
      for (const marker of (expected.readBackMarkers as string[] | undefined) ?? []) {
        expect(all.split(marker).length - 1, `${marker} appears once`).toBe(1);
      }
      expect(back.whatItWillDo.length + back.whatItWontDo.length).toBeGreaterThan(5);
      return;
    }
    case "change": {
      const duty = dutyOf(c.duty);
      const store = new MemoryDutyStore();
      await store.put(duty);
      const result = await changeDuty({
        current: duty,
        proposal: DutyProposal.parse(c.proposal),
        actor: actorOf(c.actor),
        store,
        at: AT,
        ...(c.ceiling
          ? {
              ceiling: LooseningCeiling.parse({
                orgId: duty.orgId,
                dutyId: duty.dutyId,
                setBy: "user-imran",
                updatedAt: AT,
                ...c.ceiling,
              }),
            }
          : {}),
        ...(c.endorsement
          ? {
              endorsement: {
                by: "user-imran",
                at: AT,
                fields: (c.endorsement.fields as string[] | undefined) ?? [],
              },
            }
          : {}),
        ...(c.mode ? { mode: c.mode } : {}),
      });
      if (expected.applied !== undefined) expect(result.applied).toBe(expected.applied);
      if (expected.verdict) expect(result.verdict).toBe(expected.verdict);
      if (expected.reasonContains) expect(result.reason).toContain(expected.reasonContains);
      if (expected.needsChoice) expect(result.needsChoice).toBe(expected.needsChoice);
      if (expected.warningsInclude) {
        expect(result.warnings.join(" ")).toContain(expected.warningsInclude);
      }
      if (expected.unresolvedIncludes) {
        expect((result.candidate?.unresolved ?? []).join(" ")).toContain(expected.unresolvedIncludes);
      }
      const saved = await store.get(duty.orgId, duty.dutyId);
      if (expected.suppliers) expect(saved?.scope.suppliers).toEqual(expected.suppliers);
      if (expected.autoApprove !== undefined) {
        expect(saved?.envelope.autoApproveBelowMinor).toBe(expected.autoApprove);
      }
      return;
    }
    case "task": {
      const result = taskForEvent({ duty: dutyOf(c.duty), eventId: c.eventId ?? "evt-1", at: AT });
      if (expected.taskCreated !== undefined) expect(result.created).toBe(expected.taskCreated);
      if (expected.reasonContains) expect(result.reason).toContain(expected.reasonContains);
      return;
    }
    case "op": {
      const duty = dutyOf(c.duty);
      const store = new MemoryDutyStore();
      await store.put(duty);
      const actor = actorOf(c.actor);
      const result =
        c.op === "activate"
          ? await activateDuty({ duty, actor, store, at: AT })
          : c.op === "pause"
            ? await pauseDuty({ duty, actor, store, at: AT })
            : c.op === "cancel"
              ? await cancelDuty({ duty, actor, store, at: AT })
              : c.op === "accept"
                ? await acceptProposal({ duty, actor, store, at: AT })
                : c.op === "decline"
                  ? await declineProposal({ duty, actor, store, until: c.until ?? "2027-04-01", at: AT })
                  : (() => {
                      throw new Error(`unknown op ${c.op}`);
                    })();
      if (expected.applied !== undefined) expect(result.applied).toBe(expected.applied);
      const saved = await store.get(duty.orgId, duty.dutyId);
      if (expected.status) expect(saved?.status).toBe(expected.status);
      if (expected.targetLevel !== undefined) {
        expect(saved?.envelope.targetLevel).toBeGreaterThanOrEqual(expected.targetLevel as number);
      }
      if (expected.declinedUntil) expect(saved?.declinedUntil).toBe(expected.declinedUntil);
      if (expected.historyLength !== undefined) {
        expect(await store.history(duty.orgId, duty.dutyId)).toHaveLength(expected.historyLength as number);
      }
      return;
    }
    case "version": {
      const duty = dutyOf(c.duty);
      const store = new MemoryDutyStore();
      await store.put(duty);
      const task = taskForEvent({ duty, eventId: c.eventId ?? "evt-1", at: AT }).task;
      expect(task?.dutyVersion).toBe(1);
      const result = await changeDuty({
        current: duty,
        proposal: DutyProposal.parse(c.proposal),
        actor: actorOf(),
        store,
        at: AT,
      });
      expect(result.applied).toBe(true);
      expect((await store.get(duty.orgId, duty.dutyId))?.version).toBe(2);
      expect(task?.dutyVersion).toBe(expected.taskVersion);
      return;
    }
    case "discover": {
      const result = discover({
        orgId: TENANT,
        duties: [dutyOf(c.duty)],
        events: DutyEvent.array().parse(c.events ?? []),
        thresholds: c.thresholds ? { ...DEFAULT_THRESHOLDS, ...c.thresholds } : DEFAULT_THRESHOLDS,
        now: c.now ?? AT,
        declined: c.declined,
      });
      if (expected.followUpEventIds) {
        expect(result.followUps.map((f) => f.eventId)).toEqual(expected.followUpEventIds);
      }
      if (expected.proposedKeys) {
        expect(result.proposedDuties.map((p) => p.key)).toEqual(expected.proposedKeys);
      }
      if (expected.proposedEvidenceCount !== undefined) {
        expect(result.proposedDuties[0]?.evidence).toHaveLength(
          expected.proposedEvidenceCount as number,
        );
      }
      if (expected.proposedTargetLevel !== undefined) {
        expect(result.proposedDuties[0]?.targetLevel).toBe(expected.proposedTargetLevel);
      }
      if (expected.ignoredIncludes) {
        expect(result.ignored.map((entry) => entry.reason).join(" ")).toContain(
          expected.ignoredIncludes as string,
        );
      }
      return;
    }
    default:
      throw new Error(`unknown duties case kind: ${c.kind}`);
  }
}

describe("duties suite (scored by code)", () => {
  it("has at least fifteen cases", () => {
    expect(suite.cases.length).toBeGreaterThanOrEqual(15);
  });

  for (const c of suite.cases) it(c.id, () => run(c));
});
