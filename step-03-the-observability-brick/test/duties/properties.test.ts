import { describe, expect, it } from "vitest";
import {
  diffAuthority,
  DutyRecord,
  overallVerdict,
  type DutyRecord as Duty,
  type QuietHours,
} from "../../src/duties/index.ts";

// Property tests for the authority comparators: no dependency, a seeded
// generator, and invariants that hold for every pair, not only the examples.

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(20270305);

function makeDuty(input: {
  approvals: string[];
  level: number;
  autoApprove: number;
  quiet: QuietHours;
}): Duty {
  return DutyRecord.parse({
    orgId: "org:sunrise-bakery",
    dutyId: "watch-bills",
    name: "Watch my bills",
    version: 1,
    status: "active",
    ownerId: "user-nadia",
    scope: { sources: ["mail/one"], suppliers: [], actions: ["read"] },
    schedule: ["0 8 * * *"],
    events: ["supplier-email"],
    envelope: {
      approvals: input.approvals,
      autoApproveBelowMinor: input.autoApprove,
      quietHours: input.quiet,
      stopConditions: ["owner.cancel"],
      targetLevel: input.level,
    },
    evidence: [],
    unresolved: [],
    createdAt: "t",
    updatedAt: "t",
  });
}

const ACTIONS = ["payment.run", "message.send", "payment.override", "close.signoff"];

function subset(sub: string[], superSet: string[]): boolean {
  return sub.every((item) => superSet.includes(item));
}

function verdictOf(diffs: ReturnType<typeof diffAuthority>, field: string) {
  return diffs.find((entry) => entry.field === field)?.verdict;
}

describe("authority diff properties", () => {
  it("a wider approval set is looser and a narrower one is tighter", () => {
    for (let i = 0; i < 200; i++) {
      const before = ACTIONS.filter(() => random() < 0.5);
      const after = ACTIONS.filter(() => random() < 0.5);
      const diffs = diffAuthority(
        makeDuty({ approvals: before, level: 1, autoApprove: 0, quiet: { start: "22:00", end: "07:00" } }),
        makeDuty({ approvals: after, level: 1, autoApprove: 0, quiet: { start: "22:00", end: "07:00" } }),
      );
      const verdict = verdictOf(diffs, "envelope.approvals");
      if (before.join() === after.join()) {
        expect(verdict).toBeUndefined();
      } else if (subset(before, after)) {
        expect(verdict).toBe("tighter");
      } else if (subset(after, before)) {
        expect(verdict).toBe("looser");
      } else {
        expect(verdict).toBe("mixed");
      }
    }
  });

  it("a lower target level or auto-approval is tighter, a higher one is looser", () => {
    for (let i = 0; i < 100; i++) {
      const levelBefore = Math.floor(random() * 6);
      const levelAfter = Math.floor(random() * 6);
      const autoBefore = Math.floor(random() * 100_000);
      const autoAfter = Math.floor(random() * 100_000);
      const diffs = diffAuthority(
        makeDuty({ approvals: [], level: levelBefore, autoApprove: autoBefore, quiet: { start: "22:00", end: "07:00" } }),
        makeDuty({ approvals: [], level: levelAfter, autoApprove: autoAfter, quiet: { start: "22:00", end: "07:00" } }),
      );
      expect(verdictOf(diffs, "envelope.targetLevel")).toBe(
        levelAfter === levelBefore ? undefined : levelAfter < levelBefore ? "tighter" : "looser",
      );
      expect(verdictOf(diffs, "envelope.autoApproveBelowMinor")).toBe(
        autoAfter === autoBefore ? undefined : autoAfter < autoBefore ? "tighter" : "looser",
      );
    }
  });

  it("wider quiet hours are tighter and narrower ones are looser", () => {
    const before = makeDuty({ approvals: [], level: 1, autoApprove: 0, quiet: { start: "22:00", end: "07:00" } });
    const wider = makeDuty({ approvals: [], level: 1, autoApprove: 0, quiet: { start: "21:00", end: "08:00" } });
    const narrower = makeDuty({ approvals: [], level: 1, autoApprove: 0, quiet: { start: "23:00", end: "06:00" } });
    expect(verdictOf(diffAuthority(before, wider), "envelope.quietHours")).toBe("tighter");
    expect(verdictOf(diffAuthority(before, narrower), "envelope.quietHours")).toBe("looser");
  });

  it("an unchanged duty has no diff and an overall same verdict", () => {
    const duty = makeDuty({ approvals: ["payment.run"], level: 2, autoApprove: 10, quiet: { start: "22:00", end: "07:00" } });
    const diffs = diffAuthority(duty, duty);
    expect(diffs).toEqual([]);
    expect(overallVerdict(diffs)).toBe("same");
  });
});
