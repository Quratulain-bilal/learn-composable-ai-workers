import { env, runInDurableObject } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { MemoryRecordStore } from "../../src/records/memory-store.ts";
import { MemoryActionKeyStore } from "../../src/triggers/action-keys.ts";
import {
  MemoryLeaseStore,
  processQueueMessage,
  QueueMessage,
  type IntakeDeps,
} from "../../src/triggers/intake.ts";
import { catchUpRun } from "../../src/triggers/schedule.ts";
import type { DutyRunDO } from "../../src/triggers/duty-run-do.ts";

// The step's acceptance tests: a two-hour outage owes one catch-up run per
// duty, and a run that waits 24 simulated hours for an approval sleeps on a
// Durable Object alarm - nothing keeps it in memory - while the approval
// still resumes it.

const TZ = "Asia/Karachi";
const OUTAGE_FROM = "2027-03-03T02:00:00Z"; // 07:00 PKT, down
const OUTAGE_TO = "2027-03-03T04:00:00Z"; // 09:00 PKT, back

function dutyRunStub(orgId: string, dutyId: string, runId: string) {
  const bindings = env as unknown as { DUTY_RUN?: DurableObjectNamespace<DutyRunDO> };
  const ns = bindings.DUTY_RUN;
  if (!ns) throw new Error("DUTY_RUN binding missing from the test config");
  return ns.get(ns.idFromName(`${orgId}:${dutyId}:${runId}`));
}

describe("a two-hour outage", () => {
  it("owes one catch-up run per duty, not one per missed tick", () => {
    // Two duties were due inside the window: the 07:30 brief and the 08:00 bills.
    const brief = catchUpRun(["30 7 * * *"], TZ, OUTAGE_FROM, OUTAGE_TO);
    const bills = catchUpRun(["0 8 * * *"], TZ, OUTAGE_FROM, OUTAGE_TO);
    expect(brief).not.toBeNull();
    expect(bills).not.toBeNull();
    // One run each: a duty with two missed slots still gets one run.
    const twoTicks = catchUpRun(["30 7 * * *", "0 8 * * *"], TZ, OUTAGE_FROM, OUTAGE_TO);
    expect(twoTicks?.missed.length).toBe(2);
    expect(twoTicks?.late).toBe(true);
  });

  it("catches up once per duty even when the transport redelivers", async () => {
    const records = new MemoryRecordStore();
    const actionKeys = new MemoryActionKeyStore();
    let modelCalls = 0;
    let notifications = 0;
    const deps: IntakeDeps = {
      lease: new MemoryLeaseStore(),
      records,
      actionKeys,
      runDuty: async ({ tasks, at }) => {
        modelCalls += 1;
        return tasks.map(({ task, nextRevision }) => ({
          taskId: task.taskId,
          draft: {
            orgId: task.orgId,
            draftId: `draft:${task.taskId}:${nextRevision}`,
            taskId: task.taskId,
            revision: nextRevision,
            recipient: "supplier@metroflour.test",
            body: "Draft reply prepared by the duty run.",
            status: "pending" as const,
            createdAt: at,
            updatedAt: at,
          },
          entry: {
            orgId: task.orgId,
            entryId: `entry:${task.taskId}:${nextRevision}`,
            taskId: task.taskId,
            revision: nextRevision,
            createdAt: at,
          },
        }));
      },
      notify: () => {
        notifications += 1;
      },
    };

    const morningBrief = QueueMessage.parse({
      orgId: "org:sunrise-bakery",
      dutyId: "morning-brief",
      dutyVersion: 1,
      source: "schedule",
      deliveredAt: OUTAGE_TO,
      schedule: { localDate: "2027-03-03" },
    });
    const watchBills = QueueMessage.parse({
      orgId: "org:sunrise-bakery",
      dutyId: "watch-bills",
      dutyVersion: 1,
      source: "schedule",
      deliveredAt: OUTAGE_TO,
      schedule: { localDate: "2027-03-03" },
    });

    // Each duty's catch-up arrives, then the queue redelivers both.
    for (const message of [morningBrief, watchBills, morningBrief, watchBills]) {
      await processQueueMessage(deps, message, OUTAGE_TO);
    }

    // One run and one notification per duty; the redeliveries cost nothing.
    expect(modelCalls).toBe(2);
    expect(notifications).toBe(2);
  });
});

describe("a duty run waiting 24 simulated hours for an approval", () => {
  const DAY_MS = 24 * 60 * 60 * 1000;
  const NOW = "2027-03-03T08:00:00+05:00";
  const ACTION_KEY = "approve:task:watch-bills:rev3";

  it("sleeps on a Durable Object alarm, not a timer in memory", async () => {
    const stub = dutyRunStub("org:sunrise-bakery", "watch-bills", "wait-alarm");
    const result = await runInDurableObject(stub, async (instance, state) => {
      const run = instance as unknown as DutyRunDO;
      const wait = await run.requestWait({
        actionKey: ACTION_KEY,
        taskId: "task:watch-bills:inv:MF-2291",
        revision: 3,
        now: NOW,
        waitMs: DAY_MS,
      });
      // The proof it sleeps: an alarm is set for exactly 24 simulated hours
      // later. A setTimeout would leave the object in memory with no alarm.
      const alarmAt = await state.storage.getAlarm();
      return { wait, alarmAt, status: await run.status() };
    });

    expect(result.wait.state).toBe("waiting");
    expect(result.wait.wakesAt).toBe("2027-03-04T03:00:00.000Z"); // 24h after 08:00 PKT
    expect(result.alarmAt).toBe(Date.parse(result.wait.wakesAt));
    expect(result.status?.state).toBe("waiting");
  });

  it("the approval still resumes it and cancels the wake-up", async () => {
    const stub = dutyRunStub("org:sunrise-bakery", "watch-bills", "wait-resume");
    const result = await runInDurableObject(stub, async (instance, state) => {
      const run = instance as unknown as DutyRunDO;
      await run.requestWait({
        actionKey: ACTION_KEY,
        taskId: "task:watch-bills:inv:MF-2291",
        revision: 3,
        now: NOW,
        waitMs: DAY_MS,
      });
      const resumed = await run.grant({ actionKey: ACTION_KEY, now: NOW });
      const alarmAt = await state.storage.getAlarm();
      return { resumed, alarmAt, status: await run.status() };
    });

    expect(result.resumed.state).toBe("resumed");
    expect(result.resumed.resumedAt).toBe(NOW);
    expect(result.alarmAt).toBeNull(); // nothing left to wake for
    expect(result.status?.state).toBe("resumed");
  });

  it("an approval for another action key cannot resume the wait", async () => {
    const stub = dutyRunStub("org:sunrise-bakery", "watch-bills", "wait-wrong-key");
    await runInDurableObject(stub, async (instance) => {
      const run = instance as unknown as DutyRunDO;
      await run.requestWait({
        actionKey: ACTION_KEY,
        taskId: "task:watch-bills:inv:MF-2291",
        revision: 3,
        now: NOW,
        waitMs: DAY_MS,
      });
      await expect(
        run.grant({ actionKey: "approve:something-else", now: NOW }),
      ).rejects.toThrow("no waiting run for that action key");
    });
  });

  it("an alarm that fires first ends the wait as timed out, not resumed", async () => {
    const stub = dutyRunStub("org:sunrise-bakery", "watch-bills", "wait-timeout");
    const status = await runInDurableObject(stub, async (instance) => {
      const run = instance as unknown as DutyRunDO;
      await run.requestWait({
        actionKey: ACTION_KEY,
        taskId: "task:watch-bills:inv:MF-2291",
        revision: 3,
        now: NOW,
        waitMs: DAY_MS,
      });
      // Simulate the 24 hours passing with no approval.
      await run.alarm();
      return run.status();
    });
    expect(status?.state).toBe("timedOut");
  });
});
