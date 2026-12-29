import { describe, expect, it } from "vitest";
import {
  THRESHOLDS,
  buildBrief,
  closedOnTimeFromRows,
  mondayOf,
  type WeeklyNumbers,
} from "../../src/brief/index.ts";
import type { UsageRow } from "../../src/usage";

/**
 * Step 42: the weekly brief - the numbers, the one that moved most, the ones
 * over a threshold, and no customer names. Missing numbers are named, never
 * guessed.
 */

function week(over: Partial<WeeklyNumbers> = {}): WeeklyNumbers {
  return {
    week: "2026-12-14",
    shopsClosedOnTime: 4,
    openExceptions: 3,
    costPerCloseUsd: "4.80",
    newCustomersFromChannel: 1,
    payingCustomers: 2,
    ...over,
  };
}

describe("the weekly brief", () => {
  it("finds the number that moved most, in percent", () => {
    const brief = buildBrief(week({ payingCustomers: 3 }), week({ payingCustomers: 1 }));
    expect(brief.movedMost?.name).toBe("paying customers");
    expect(brief.movedMost?.changePct).toBe(200);
  });

  it("says so when there is no previous week", () => {
    const brief = buildBrief(week(), null);
    expect(brief.movedMost).toBeNull();
    expect(brief.text).toContain("no previous week");
  });

  it("never divides by a zero base", () => {
    const brief = buildBrief(
      week({ newCustomersFromChannel: 5 }),
      week({ newCustomersFromChannel: 0 }),
    );
    expect(brief.movedMost?.name).not.toBe("new customers from the channel");
  });

  it("calls out anything over a threshold", () => {
    const brief = buildBrief(week({ openExceptions: THRESHOLDS.openExceptions + 1 }), null);
    expect(brief.overThreshold.join(" ")).toContain("open exceptions");
    const quiet = buildBrief(week(), null);
    expect(quiet.overThreshold).toHaveLength(0);
    expect(quiet.text).toContain("Over the threshold: none");
  });

  it("names a missing number instead of guessing it", () => {
    const brief = buildBrief(week({ openExceptions: null }), null, {
      "open exceptions": "no persisted rows yet",
    });
    expect(brief.text).toContain("open exceptions: no data yet");
    expect(brief.text).toContain("no persisted rows yet");
  });

  it("carries no customer names - only the metrics", () => {
    const brief = buildBrief(week(), week());
    expect(brief.text).toContain("No customer names appear in this brief.");
  });

  it("week starts on Monday", () => {
    expect(mondayOf(new Date("2026-12-10T15:00:00Z"))).toBe("2026-12-07");
    expect(mondayOf(new Date("2026-12-13T01:00:00Z"))).toBe("2026-12-07");
    expect(mondayOf(new Date("2026-12-14T09:00:00Z"))).toBe("2026-12-14");
  });
});

/**
 * shopsClosedOnTime, from persisted rows (definition set 2026-12-12, before
 * any close ran through the persisted path): an accepted monthly_close_complete
 * row inside the week whose job month parses, completed by the 7th of the
 * following month. One shop, counted once.
 */
describe("closedOnTimeFromRows", () => {
  const WEEK = "2026-12-07"; // Mon 7 Dec .. Sun 13 Dec

  function row(over: Partial<UsageRow>): UsageRow {
    return {
      correlationId: `corr-${Math.random()}`,
      companyId: "co-1",
      kind: "close",
      name: "monthly_close_complete",
      tokensIn: 0,
      tokensOut: 0,
      costMicroUsd: "0",
      reviewMinutes: 0,
      outcome: "accepted",
      at: "2026-12-07T09:00:00.000Z",
      jobId: "company:co-1:close:2026-11",
      ...over,
    };
  }

  it("counts an on-time close once per shop, even with two accepted rows", () => {
    const rows = [
      row({ correlationId: "a", at: "2026-12-07T09:00:00.000Z" }),
      row({ correlationId: "b", at: "2026-12-07T18:00:00.000Z" }),
      row({ correlationId: "c", companyId: "co-2", jobId: "company:co-2:close:2026-11" }),
    ];
    expect(closedOnTimeFromRows(rows, WEEK)).toBe(2);
  });

  it("does not count a close completed after the 7th of the following month", () => {
    // November's close was due by end of 7 December.
    const late = row({ at: "2026-12-08T09:00:00.000Z" });
    const onTime = row({ correlationId: "x", at: "2026-12-07T23:59:59.000Z" });
    expect(closedOnTimeFromRows([late], WEEK)).toBe(0);
    expect(closedOnTimeFromRows([onTime], WEEK)).toBe(1);
  });

  it("a December close is on time until 7 January (the month rolls over)", () => {
    const inDecember = row({ jobId: "company:co-1:close:2026-12", at: "2026-12-12T08:00:00.000Z" });
    expect(closedOnTimeFromRows([inDecember], WEEK)).toBe(1);
  });

  it("never counts a row whose job month cannot be read - no date, no claim", () => {
    expect(closedOnTimeFromRows([row({ jobId: "made-up-job-5" })], WEEK)).toBe(0);
    expect(closedOnTimeFromRows([row({ jobId: undefined })], WEEK)).toBe(0);
    expect(closedOnTimeFromRows([row({ jobId: "company:co-1:close:not-a-month" })], WEEK)).toBe(0);
  });

  it("counts only accepted monthly_close_complete rows of kind close", () => {
    expect(closedOnTimeFromRows([row({ kind: "tool_call" })], WEEK)).toBe(0);
    expect(closedOnTimeFromRows([row({ name: "monthly_close" })], WEEK)).toBe(0);
    expect(closedOnTimeFromRows([row({ outcome: "corrected" })], WEEK)).toBe(0);
    expect(closedOnTimeFromRows([row({ outcome: "refused" })], WEEK)).toBe(0);
  });

  it("ignores rows outside the week, whatever their job month", () => {
    const before = row({ at: "2026-12-06T23:00:00.000Z" });
    const after = row({ at: "2026-12-14T00:00:00.000Z" });
    expect(closedOnTimeFromRows([before, after], WEEK)).toBe(0);
  });

  it("accepts the underscore job-id form the workflow also writes", () => {
    const rows = [row({ jobId: "company_co_1_close_2026-11" })];
    expect(closedOnTimeFromRows(rows, WEEK)).toBe(1);
  });

  it("an unparseable week string counts nothing rather than throwing", () => {
    expect(closedOnTimeFromRows([row({})], "not-a-date")).toBe(0);
    expect(closedOnTimeFromRows([], WEEK)).toBe(0);
  });
});
