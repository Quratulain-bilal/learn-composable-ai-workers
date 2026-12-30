import { describe, expect, it } from "vitest";
import {
  MemoryEventLog,
  MemoryEventQueue,
  publicEventView,
  publishCloseEvent,
} from "../../src/long-work/events";

describe("close events", () => {
  it("publishes through the Queue and reaches only the same company", async () => {
    const log = new MemoryEventLog();
    const queue = new MemoryEventQueue(log);
    const event = await publishCloseEvent(queue, {
      companyId: "co-a",
      type: "close.waiting_for_you",
      period: "2026-10",
      taskId: "company_co-a_close_2026-10",
      summary: "3 open questions waiting for the owner",
    });
    expect(event.eventId).toBeTruthy();

    const mine = await log.listForCompany("co-a");
    expect(mine).toHaveLength(1);
    expect(mine[0]?.type).toBe("close.waiting_for_you");

    const other = await log.listForCompany("co-b");
    expect(other).toHaveLength(0);
  });

  it("carries no record contents — only ids and a short summary", async () => {
    const log = new MemoryEventLog();
    const queue = new MemoryEventQueue(log);
    await publishCloseEvent(queue, {
      companyId: "co-a",
      type: "close.ready_to_approve",
      period: "2026-10",
      taskId: "company_co-a_close_2026-10",
      summary: "Exceptions cleared; ready for reviewer sign-off",
    });
    const [event] = await log.listForCompany("co-a");
    const view = publicEventView(event!);
    const keys = Object.keys(view).sort();
    expect(keys).toEqual([
      "at",
      "eventId",
      "period",
      "summary",
      "taskId",
      "type",
    ]);
    // Summary must not leak amounts or record text.
    expect(String(view.summary)).not.toMatch(/\d+\.\d{2}/);
    expect(String(view.summary)).not.toMatch(/PKR|USD|Metro|Flour|Harbor|vendor/i);
    expect(Object.keys(view).sort()).toEqual([
      "at",
      "eventId",
      "period",
      "summary",
      "taskId",
      "type",
    ]);
  });

  it("truncates a runaway summary", async () => {
    const log = new MemoryEventLog();
    const queue = new MemoryEventQueue(log);
    const event = await publishCloseEvent(queue, {
      companyId: "co-a",
      type: "close.waiting_for_you",
      period: "2026-10",
      taskId: "t1",
      summary: "x".repeat(500),
    });
    expect(event.summary.length).toBeLessThanOrEqual(200);
  });
});
