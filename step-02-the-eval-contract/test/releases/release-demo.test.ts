/**
 * Step 44 demo: one approved lesson from step 43 released to a made-up
 * company, the canary's comparison against the current release, an
 * automatic rollback when it does worse, a promote when it does better,
 * and a manual rollback in one command.
 *
 * The accuracy and cost numbers below are SCRIPTED (made-up, like step
 * 42's scripted proposer and judge) — a demo of the mechanism, not
 * evidence of improvement. The routing counts are real: they come from
 * the deterministic hash. The output below is what NOTES.md records.
 */

import { describe, expect, it } from "vitest";
import {
  ReleaseStore,
  createRelease,
  rollbackRelease,
} from "../../src/releases/release";
import { routeAssignment, evaluateCanary } from "../../src/releases/canary";

const LESSON_FROM_STEP_42 =
  "lm-co-alpha-1: When the owner answers personal for fuel, categorise the expense as personal drawings, never as a business cost.";

describe("one release and canary comparison for a made-up company", () => {
  it("routes one in ten, rolls back a worse canary, keeps a better one, and rolls back by hand", async () => {
    const store = new ReleaseStore();

    const base = await createRelease(store, {
      orgId: "co-demo",
      manifest: {
        lessons: [],
        typedTools: [],
        fromCandidates: [],
        gatedHow: "initial release, nothing to gate",
        approvedBy: "expert-demo",
      },
    });
    const withLesson = await createRelease(store, {
      orgId: "co-demo",
      manifest: {
        lessons: [LESSON_FROM_STEP_42],
        typedTools: ["parseBankCsv"],
        fromCandidates: ["cand-co-alpha-1"],
        gatedHow: "step 42 gate passed 2026-12-10, judge openai/gpt-oss-120b, average 0.92, no case below 0.9",
        approvedBy: "expert-demo",
      },
    });

    await store.startCanary("co-demo", withLesson.number);

    // Real routing: 200 assignment IDs through the deterministic hash.
    let canaried = 0;
    const counts = new Map<number, number>();
    for (let i = 0; i < 200; i += 1) {
      const route = await routeAssignment(store, "co-demo", `asg-${i}`);
      if (route.canary) canaried += 1;
      if (route.releaseNumber !== null) {
        counts.set(route.releaseNumber, (counts.get(route.releaseNumber) ?? 0) + 1);
      }
    }

    // SCRIPTED comparison 1: the canary does worse -> automatic rollback.
    const worse = await evaluateCanary(store, "co-demo", {
      canary: { accuracy: 0.72, costMicroUsdPerAssignment: 950, assignments: canaried },
      current: { accuracy: 0.9, costMicroUsdPerAssignment: 800, assignments: 200 - canaried },
      measures: { minAccuracyDelta: 0 },
    });
    const afterWorse = await store.current("co-demo");

    // A second candidate release, this time SCRIPTED as better -> kept.
    const better = await createRelease(store, {
      orgId: "co-demo",
      manifest: {
        lessons: [LESSON_FROM_STEP_42],
        typedTools: ["parseBankCsv"],
        fromCandidates: ["cand-co-alpha-2"],
        gatedHow: "step 42 gate passed 2026-12-10, judge openai/gpt-oss-120b, average 0.95",
        approvedBy: "expert-demo",
      },
    });
    await store.startCanary("co-demo", better.number);
    const kept = await evaluateCanary(store, "co-demo", {
      canary: { accuracy: 0.93, costMicroUsdPerAssignment: 700, assignments: 20 },
      current: { accuracy: 0.9, costMicroUsdPerAssignment: 800, assignments: 180 },
      measures: { minAccuracyDelta: 0 },
    });
    const afterKept = await store.current("co-demo");

    // Manual rollback: one command, back to the parent.
    const manual = await rollbackRelease(store, "co-demo", {
      by: "expert-demo",
      reason: "owner reported a wrong cash answer for one shop",
    });
    const afterManual = await store.current("co-demo");

    // The tenant wall in the demo: another company sees none of this.
    const otherCompany = await routeAssignment(store, "co-other", "asg-0");

    const report = {
      "co-demo": {
        releases: [
          { number: base.number, lessons: base.manifest.lessons.length },
          { number: withLesson.number, parent: withLesson.parentNumber, lessons: withLesson.manifest.lessons },
        ],
        canaryRouting: {
          assignments: 200,
          canaried,
          split: Object.fromEntries([...counts.entries()].sort((a, b) => a[0] - b[0])),
        },
        comparisonWorse: { verdict: worse.reason, currentAfter: afterWorse?.number },
        comparisonBetter: { verdict: kept.reason, currentAfter: afterKept?.number },
        manualRollback: { restored: manual.restored, currentAfter: afterManual?.number },
      },
      "co-other": { route: otherCompany },
    };
    console.log("DEMO REPORT\n" + JSON.stringify(report, null, 2));

    // The demo's claims, asserted:
    expect(canaried).toBeGreaterThanOrEqual(15);
    expect(canaried).toBeLessThanOrEqual(25);
    expect(worse.rolledBack).toBe(true);
    expect(afterWorse?.number).toBe(base.number);
    expect(kept.rolledBack).toBe(false);
    expect(afterKept?.number).toBe(better.number);
    expect(manual.restored).toBe(base.number);
    expect(afterManual?.number).toBe(base.number);
    expect(otherCompany.canary).toBe(false);
    expect(otherCompany.releaseNumber).toBeNull();
  });
});
