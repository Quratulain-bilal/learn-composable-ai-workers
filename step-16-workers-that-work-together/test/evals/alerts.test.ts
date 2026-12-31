import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { HeldNotifications } from "../../src/triggers/intake.ts";
import {
  decideTier,
  EventClass,
  InterruptionRule,
  scoreAlerts,
  type KeyDay,
  type LabelledEvent,
  type SentNotification,
} from "../../src/triggers/interrupt.ts";
import type { QuietHours } from "../../src/triggers/schedule.ts";

// The alerts suite: the interruption rule scored by code on labelled days.
// No model and no key; the labels come from the frozen answer keys.

const loaded = import.meta.glob("../../evals/cases/alerts/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

interface TierCase {
  id: string;
  kind: "tier";
  rule: Record<string, unknown>;
  eventClass: string;
  now: string;
  tz: string;
  quietHours?: QuietHours;
  actionDeadline?: string;
  expect: {
    tier: string;
    releaseAt?: string;
    detectedAt?: string;
    escalateAt?: string;
  };
}

interface HoldCase {
  id: string;
  kind: "hold";
  holds: Array<{
    orgId: string;
    sourceEventId: string;
    until: string;
    detectedAt: string;
    escalateAt?: string;
  }>;
  flushAt: string[];
  expect: {
    flushed: number[];
    releasedBecause: string[];
    detectedAt: string[];
  };
}

interface ScoreCase {
  id: string;
  kind: "score";
  events: LabelledEvent[];
  notifications: SentNotification[];
  days: KeyDay[];
  expect: {
    precision?: { numerator: number; denominator: number };
    recall?: { numerator: number; denominator: number };
    quietDays?: number;
    quietInterruptions?: number;
    falsePositives?: string[];
  };
}

type Case = TierCase | HoldCase | ScoreCase;

const suite = {
  cases: Object.values(loaded)
    .map((raw) => parse(raw) as { cases: Case[] })
    .flatMap((s) => s.cases),
};

describe("alerts suite", () => {
  it("has at least 12 cases", () => {
    expect(suite.cases.length).toBeGreaterThanOrEqual(12);
  });

  const tiers = suite.cases.filter((c): c is TierCase => c.kind === "tier");
  for (const c of tiers) {
    it(`tier: ${c.id}`, () => {
      const decision = decideTier({
        rule: InterruptionRule.parse(c.rule),
        eventClass: EventClass.parse(c.eventClass),
        now: c.now,
        tz: c.tz,
        ...(c.quietHours !== undefined ? { quietHours: c.quietHours } : {}),
        ...(c.actionDeadline !== undefined ? { actionDeadline: c.actionDeadline } : {}),
      });
      expect(decision.tier).toBe(c.expect.tier);
      if (c.expect.releaseAt !== undefined) expect(decision.releaseAt).toBe(c.expect.releaseAt);
      if (c.expect.detectedAt !== undefined) expect(decision.detectedAt).toBe(c.expect.detectedAt);
      if (c.expect.escalateAt !== undefined) expect(decision.escalateAt).toBe(c.expect.escalateAt);
    });
  }

  const holds = suite.cases.filter((c): c is HoldCase => c.kind === "hold");
  for (const c of holds) {
    it(`hold: ${c.id}`, async () => {
      const held = new HeldNotifications();
      for (const entry of c.holds) held.hold({ ...entry, tasks: [] });
      const flushed: number[] = [];
      const releasedBecause: string[] = [];
      const detectedAt: string[] = [];
      for (const at of c.flushAt) {
        flushed.push(
          await held.flushDue(at, (input) => {
            releasedBecause.push(input.releasedBecause);
            detectedAt.push(input.detectedAt);
          }),
        );
      }
      expect(flushed).toEqual(c.expect.flushed);
      expect(releasedBecause).toEqual(c.expect.releasedBecause);
      expect(detectedAt).toEqual(c.expect.detectedAt);
      expect(held.pending).toBe(0);
    });
  }

  const scores = suite.cases.filter((c): c is ScoreCase => c.kind === "score");
  for (const c of scores) {
    it(`score: ${c.id}`, () => {
      const score = scoreAlerts(c.events, c.notifications, c.days);
      if (c.expect.precision !== undefined) expect(score.precision).toEqual(c.expect.precision);
      if (c.expect.recall !== undefined) expect(score.recall).toEqual(c.expect.recall);
      if (c.expect.quietDays !== undefined) expect(score.quietDays.days).toBe(c.expect.quietDays);
      if (c.expect.quietInterruptions !== undefined) {
        expect(score.quietDays.interruptions).toBe(c.expect.quietInterruptions);
      }
      if (c.expect.falsePositives !== undefined) {
        expect(score.falsePositives.map((fp) => fp.eventId).sort()).toEqual(
          [...c.expect.falsePositives].sort(),
        );
      }
    });
  }

  it("pooled over every score case, the counts are reported, never a bare percentage", () => {
    // Pooled as the design call says: all cases together, one set of counts.
    const pooled = scoreAlerts(
      scores.flatMap((c) => c.events),
      scores.flatMap((c) => c.notifications),
      scores.flatMap((c) => c.days),
    );
    // Hand-counted from the cases: 9 notifications, 8 of them key-expected;
    // 8 material events, all 8 notified.
    expect(pooled.precision).toEqual({ numerator: 8, denominator: 9 });
    expect(pooled.recall).toEqual({ numerator: 8, denominator: 8 });
  });
});
