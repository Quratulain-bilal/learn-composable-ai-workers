/**
 * Step 44 — releases, canary, rollback and the learning budget.
 *
 * Tests first: a release is immutable once created; a canary sends about
 * one assignment in ten for its company to the new release and never to
 * another company's; a canary that does worse than the current release
 * rolls back automatically; a manual rollback restores the previous
 * release in one command; dreaming stops when the company's learning
 * budget is spent (and after three dreams in a row with nothing passing).
 */

import { describe, expect, it } from "vitest";
import {
  ReleaseStore,
  createRelease,
  rollbackRelease,
} from "../../src/releases/release";
import {
  routeAssignment,
  evaluateCanary,
} from "../../src/releases/canary";
import { LearningBudget } from "../../src/releases/budget";

describe("releases", () => {
  it("a release is immutable once created", async () => {
    const store = new ReleaseStore();
    const release = await createRelease(store, {
      orgId: "co-a",
      manifest: {
        lessons: ["lm-1", "lm-2"],
        typedTools: [],
        fromCandidates: ["cand-a-1"],
        gatedHow: "gate passed 2026-12-10, judge openai/gpt-oss-120b",
        approvedBy: "expert-a",
      },
    });
    expect(release.number).toBe(1);
    expect(() => {
      release.manifest.lessons.push("lm-evil");
    }).toThrow();
    expect(() => {
      (release as { number: number }).number = 99;
    }).toThrow();
    const again = await createRelease(store, {
      orgId: "co-a",
      manifest: {
        lessons: ["lm-3"],
        typedTools: [],
        fromCandidates: ["cand-a-2"],
        gatedHow: "gate passed",
        approvedBy: "expert-a",
      },
    });
    expect(again.number).toBe(2);
    expect(again.parentNumber).toBe(1);
    const stored = await store.get("co-a", 1);
    expect(stored?.manifest.lessons).toEqual(["lm-1", "lm-2"]);
  });

  it("manual rollback restores the previous release in one command", async () => {
    const store = new ReleaseStore();
    await createRelease(store, {
      orgId: "co-a",
      manifest: { lessons: ["lm-1"], typedTools: [], fromCandidates: [], gatedHow: "g", approvedBy: "e" },
    });
    await createRelease(store, {
      orgId: "co-a",
      manifest: { lessons: ["lm-1", "lm-2"], typedTools: [], fromCandidates: [], gatedHow: "g", approvedBy: "e" },
    });
    expect((await store.current("co-a"))?.number).toBe(2);
    const back = await rollbackRelease(store, "co-a", { by: "expert-a", reason: "manual" });
    expect(back.restored).toBe(1);
    expect((await store.current("co-a"))?.number).toBe(1);
  });
});

describe("the canary", () => {
  it("sends about one assignment in ten for its company to the new release", async () => {
    const store = new ReleaseStore();
    await createRelease(store, {
      orgId: "co-a",
      manifest: { lessons: ["lm-1"], typedTools: [], fromCandidates: [], gatedHow: "g", approvedBy: "e" },
    });
    await createRelease(store, {
      orgId: "co-a",
      manifest: { lessons: ["lm-1", "lm-2"], typedTools: [], fromCandidates: [], gatedHow: "g", approvedBy: "e" },
    });
    await store.startCanary("co-a", 2);
    let canaried = 0;
    for (let i = 0; i < 200; i += 1) {
      const route = await routeAssignment(store, "co-a", `asg-${i}`);
      if (route.canary) canaried += 1;
      expect(route.releaseNumber === 1 || route.releaseNumber === 2).toBe(true);
    }
    expect(canaried).toBeGreaterThanOrEqual(15);
    expect(canaried).toBeLessThanOrEqual(25);
  });

  it("never sends another company's assignment to the canary", async () => {
    const store = new ReleaseStore();
    await createRelease(store, {
      orgId: "co-a",
      manifest: { lessons: ["lm-1"], typedTools: [], fromCandidates: [], gatedHow: "g", approvedBy: "e" },
    });
    await createRelease(store, {
      orgId: "co-a",
      manifest: { lessons: ["lm-1", "lm-2"], typedTools: [], fromCandidates: [], gatedHow: "g", approvedBy: "e" },
    });
    await store.startCanary("co-a", 2);
    for (let i = 0; i < 50; i += 1) {
      const route = await routeAssignment(store, "co-b", `asg-${i}`);
      // co-b has no releases at all: it must fall back to its own current
      // (none) and never see co-a's canary or releases.
      expect(route.canary).toBe(false);
      expect(route.releaseNumber).toBeNull();
    }
    // co-a's own canary still runs.
    const mine = await routeAssignment(store, "co-a", "asg-0");
    expect(mine.releaseNumber === 1 || mine.releaseNumber === 2).toBe(true);
  });

  it("a canary that does worse than the current release on my measures rolls back automatically", async () => {
    const store = new ReleaseStore();
    await createRelease(store, {
      orgId: "co-a",
      manifest: { lessons: ["lm-1"], typedTools: [], fromCandidates: [], gatedHow: "g", approvedBy: "e" },
    });
    await createRelease(store, {
      orgId: "co-a",
      manifest: { lessons: ["lm-1", "lm-2"], typedTools: [], fromCandidates: [], gatedHow: "g", approvedBy: "e" },
    });
    await store.startCanary("co-a", 2);
    // The canary's accuracy on 10 assignments is worse than the current release's.
    const verdict = await evaluateCanary(store, "co-a", {
      canary: { accuracy: 0.6, costMicroUsdPerAssignment: 900, assignments: 10 },
      current: { accuracy: 0.9, costMicroUsdPerAssignment: 800, assignments: 10 },
      measures: { minAccuracyDelta: 0 },
    });
    expect(verdict.rolledBack).toBe(true);
    expect((await store.current("co-a"))?.number).toBe(1);
    expect((await store.get("co-a", 2))?.status).toBe("rolled-back");
  });

  it("a canary that is not worse keeps the new release", async () => {
    const store = new ReleaseStore();
    await createRelease(store, {
      orgId: "co-a",
      manifest: { lessons: ["lm-1"], typedTools: [], fromCandidates: [], gatedHow: "g", approvedBy: "e" },
    });
    await createRelease(store, {
      orgId: "co-a",
      manifest: { lessons: ["lm-1", "lm-2"], typedTools: [], fromCandidates: [], gatedHow: "g", approvedBy: "e" },
    });
    await store.startCanary("co-a", 2);
    const verdict = await evaluateCanary(store, "co-a", {
      canary: { accuracy: 0.92, costMicroUsdPerAssignment: 750, assignments: 10 },
      current: { accuracy: 0.9, costMicroUsdPerAssignment: 800, assignments: 10 },
      measures: { minAccuracyDelta: 0 },
    });
    expect(verdict.rolledBack).toBe(false);
    expect((await store.current("co-a"))?.number).toBe(2);
  });
});

describe("the learning budget", () => {
  it("dreaming stops when the company's learning budget is spent", async () => {
    const budget = new LearningBudget({ orgId: "co-a", period: "2026-12", limitMicroUsd: 3000 });
    expect(await budget.mayDream()).toBe(true);
    await budget.spend({ activity: "dream", microUsd: 2000 });
    expect(await budget.mayDream()).toBe(true);
    await budget.spend({ activity: "gate", microUsd: 1500 }); // total 3500 > 3000
    expect(await budget.mayDream()).toBe(false);
    expect(await budget.reason()).toMatch(/budget/i);
  });

  it("dreaming stops at exactly the limit, not only past it", async () => {
    const budget = new LearningBudget({ orgId: "co-a", period: "2026-12", limitMicroUsd: 3000 });
    await budget.spend({ activity: "dream", microUsd: 3000 });
    expect(await budget.mayDream()).toBe(false);
    expect(await budget.reason()).toMatch(/budget/i);
    // The spend is still recorded honestly: the measurement stays true.
    expect(await budget.spentMicroUsd()).toBe(3000);
  });

  it("three dreams in a row with nothing that passes stop dreaming", async () => {
    const budget = new LearningBudget({ orgId: "co-a", period: "2026-12", limitMicroUsd: 1_000_000 });
    await budget.recordDreamOutcome(0);
    await budget.recordDreamOutcome(0);
    expect(await budget.mayDream()).toBe(true);
    await budget.recordDreamOutcome(0);
    expect(await budget.mayDream()).toBe(false);
    expect(await budget.reason()).toMatch(/three/i);
    // A dream that passes resets the streak.
    const fresh = new LearningBudget({ orgId: "co-a", period: "2026-12", limitMicroUsd: 1_000_000 });
    await fresh.recordDreamOutcome(0);
    await fresh.recordDreamOutcome(0);
    await fresh.recordDreamOutcome(1);
    expect(await fresh.mayDream()).toBe(true);
  });
});
