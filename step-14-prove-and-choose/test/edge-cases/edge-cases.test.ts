import { describe, expect, it } from "vitest";
import { CASES } from "./cases";
import { compareCases, formatTable } from "./harness";

/**
 * Step 45: the edge-case suite runs like the golden set (recorded answers
 * and judge verdicts, no key in CI) and prints the worker vs plain-model
 * comparison. A case without recorded verdicts is reported as unrecorded -
 * never counted as a pass.
 *
 * The worker does not pass every case yet: each failure below is an open
 * case for the expert-approved KSoR addition that fixes it. The list is
 * explicit so a fix (which removes one) and a regression (which adds one)
 * both show up as a test failure instead of passing silently.
 */

const KNOWN_WORKER_FAILURES = [
  "ec-expense-3",
  "ec-expense-4",
  "ec-expense-6",
  "ec-bank-7",
  "ec-udhaar-5",
  "ec-close-2",
  "ec-sale-1",
];

describe("edge-case suite (the map of the moat)", () => {
  it("has at least twenty confirmed cases", () => {
    expect(CASES.length).toBeGreaterThanOrEqual(20);
  });

  it("every case has the expert's answer, its source and why a generic competitor fails", () => {
    for (const c of CASES) {
      expect(c.expected.length, c.id).toBeGreaterThan(0);
      expect(c.whyGenericFails.length, c.id).toBeGreaterThan(0);
      expect(c.source.length, c.id).toBeGreaterThan(0);
      expect(c.scenario.length, c.id).toBeGreaterThan(0);
    }
    const ids = CASES.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has a recorded answer and a named judge for every case", () => {
    for (const c of CASES) {
      expect(c.workerAnswer, c.id).toBeDefined();
      expect(c.plainModelAnswer, c.id).toBeDefined();
      expect(c.workerVerdict, c.id).toBeDefined();
      expect(c.plainModelVerdict, c.id).toBeDefined();
      expect(c.judgedBy, c.id).toBeTruthy();
    }
  });

  it("prints the worker vs plain-model comparison", () => {
    const table = formatTable(compareCases(CASES));
    console.log(table);
    const results = compareCases(CASES);
    expect(results.filter((r) => r.worker === "pass").length).toBe(17);
    expect(results.filter((r) => r.plainModel === "pass").length).toBe(10);
  });

  it("the worker's open failures are exactly the known list (a fix removes one, a regression adds one)", () => {
    const failing = compareCases(CASES)
      .filter((r) => r.worker === "fail")
      .map((r) => r.id)
      .sort();
    expect(failing).toEqual([...KNOWN_WORKER_FAILURES].sort());
  });
});
