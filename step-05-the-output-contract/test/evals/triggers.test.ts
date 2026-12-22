import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { MemoryRecordStore } from "../../src/records/memory-store.ts";
import { MemoryActionKeyStore } from "../../src/triggers/action-keys.ts";
import {
  HeldNotifications,
  MemoryLeaseStore,
  processQueueMessage,
  QueueMessage,
  type IntakeDeps,
} from "../../src/triggers/intake.ts";
import {
  catchUpRun,
  firesInWindow,
  isQuiet,
  localParts,
  type QuietHours,
} from "../../src/triggers/schedule.ts";

// The triggers suite: schedules in the tenant's zone, quiet hours from the
// duty, resumes and a two-hour outage. Scored by code, no model and no key.

const loaded = import.meta.glob("../../evals/cases/triggers/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

interface Delivery {
  now: string;
  message: Record<string, unknown>;
}

interface Case {
  id: string;
  kind: "fires" | "catchup" | "quiet" | "intake";
  // fires / catchup
  schedules?: string[];
  tz?: string;
  from?: string;
  to?: string;
  // quiet
  at?: string;
  quietHours?: QuietHours;
  // intake
  deliveries?: Delivery[];
  dutyContext?: { tz?: string; quietHours?: QuietHours };
  /** Code judges the event urgent (the step-7 test); default false. */
  urgent?: boolean;
  flushAt?: string[];
  expect: Record<string, unknown>;
}

interface Suite {
  cases: Case[];
}

const suite: Suite = {
  cases: Object.values(loaded)
    .map((raw) => parse(raw) as Suite)
    .flatMap((s) => s.cases),
};

function casesOf(kind: Case["kind"]): Case[] {
  return suite.cases.filter((c) => c.kind === kind);
}

interface IntakeRun {
  statuses: string[];
  tasksOpened: number;
  tasksRevised: number;
  notifiedNow: number;
  deferred: number;
  deferredUntil?: string;
  modelCalls: number;
  notifications: number;
  flushed: number[];
  held: HeldNotifications;
  notifyList: string[];
}

async function runIntake(c: Case): Promise<IntakeRun> {
  const records = new MemoryRecordStore();
  const held = new HeldNotifications();
  const notifyList: string[] = [];
  let modelCalls = 0;
  let notifiedNow = 0;
  let deferred = 0;
  let deferredUntil: string | undefined;

  const notify = (input: { orgId: string; sourceEventId: string }): void => {
    notifyList.push(`${input.orgId}|${input.sourceEventId}`);
  };

  const deps: IntakeDeps = {
    lease: new MemoryLeaseStore(),
    records,
    actionKeys: new MemoryActionKeyStore(),
    isUrgent: () => c.urgent === true,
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
    notify: (input) => {
      notifiedNow += 1;
      notify(input);
    },
    ...(c.dutyContext !== undefined
      ? {
          dutyContext: () => c.dutyContext ?? null,
          holdNotification: (input: {
            orgId: string;
            sourceEventId: string;
            tasks: Parameters<typeof held.hold>[0]["tasks"];
            until: string;
            detectedAt: string;
          }) => {
            deferred += 1;
            deferredUntil = input.until;
            held.hold(input);
          },
        }
      : {}),
  };

  const statuses: string[] = [];
  let tasksOpened = 0;
  let tasksRevised = 0;
  for (const delivery of c.deliveries ?? []) {
    const result = await processQueueMessage(
      deps,
      QueueMessage.parse(delivery.message),
      delivery.now,
    );
    statuses.push(result.status);
    tasksOpened += result.tasksOpened;
    tasksRevised += result.tasksRevised;
    if (result.deferredUntil !== undefined && deferredUntil === undefined) {
      deferredUntil = result.deferredUntil;
    }
  }

  const flushed: number[] = [];
  for (const at of c.flushAt ?? []) {
    flushed.push(await held.flushDue(at, notify));
  }

  return {
    statuses,
    tasksOpened,
    tasksRevised,
    notifiedNow,
    deferred,
    ...(deferredUntil !== undefined ? { deferredUntil } : {}),
    modelCalls,
    notifications: notifyList.length,
    flushed,
    held,
    notifyList,
  };
}

describe("triggers suite", () => {
  it("has at least 12 cases", () => {
    expect(suite.cases.length).toBeGreaterThanOrEqual(12);
  });

  describe("fires: the brief at 07:30 Pakistan time", () => {
    for (const c of casesOf("fires")) {
      it(c.id, () => {
        const fires = firesInWindow(c.schedules ?? [], c.tz ?? "", c.from ?? "", c.to ?? "");
        const expect_ = c.expect as {
          count?: number;
          localDate?: string;
          at?: string;
        };
        expect(fires.length).toBe(expect_.count ?? fires.length);
        if (expect_.localDate !== undefined) {
          expect(fires[0]?.localDate).toBe(expect_.localDate);
        }
        if (expect_.at !== undefined) {
          expect(fires[0]?.at).toBe(expect_.at);
        }
      });
    }
  });

  describe("catchup: a two-hour outage catches up once per duty", () => {
    for (const c of casesOf("catchup")) {
      it(c.id, () => {
        const run = catchUpRun(c.schedules ?? [], c.tz ?? "", c.from ?? "", c.to ?? "");
        const expect_ = c.expect as {
          runs: number;
          late?: boolean;
          sourceEventId?: string;
          missed?: number;
        };
        if (expect_.runs === 0) {
          expect(run).toBeNull();
          return;
        }
        expect(run).not.toBeNull();
        expect(expect_.runs).toBe(1);
        if (expect_.late !== undefined) expect(run?.late).toBe(expect_.late);
        if (expect_.sourceEventId !== undefined) {
          expect(run?.sourceEventId).toBe(expect_.sourceEventId);
        }
        if (expect_.missed !== undefined) expect(run?.missed.length).toBe(expect_.missed);
      });
    }
  });

  describe("quiet: the window is wall clock in the tenant's zone", () => {
    for (const c of casesOf("quiet")) {
      it(c.id, () => {
        const quiet = isQuiet(localParts(c.at ?? "", c.tz ?? ""), c.quietHours ?? {
          start: "00:00",
          end: "00:00",
        });
        expect(quiet).toBe((c.expect as { quiet: boolean }).quiet);
      });
    }
  });

  describe("intake: holds, resumes and redeliveries", () => {
    for (const c of casesOf("intake")) {
      it(c.id, async () => {
        const run = await runIntake(c);
        const expect_ = c.expect as {
          statuses?: string[];
          tasksOpened?: number;
          tasksRevised?: number;
          notifiedNow?: number;
          deferred?: number;
          deferredUntil?: string;
          modelCalls?: number;
          notifications?: number;
          flushed?: number[];
        };
        if (expect_.statuses !== undefined) expect(run.statuses).toEqual(expect_.statuses);
        if (expect_.tasksOpened !== undefined) expect(run.tasksOpened).toBe(expect_.tasksOpened);
        if (expect_.tasksRevised !== undefined) expect(run.tasksRevised).toBe(expect_.tasksRevised);
        if (expect_.notifiedNow !== undefined) expect(run.notifiedNow).toBe(expect_.notifiedNow);
        if (expect_.deferred !== undefined) expect(run.deferred).toBe(expect_.deferred);
        if (expect_.deferredUntil !== undefined) {
          expect(run.deferredUntil).toBe(expect_.deferredUntil);
        }
        if (expect_.modelCalls !== undefined) expect(run.modelCalls).toBe(expect_.modelCalls);
        if (expect_.notifications !== undefined) {
          expect(run.notifications).toBe(expect_.notifications);
        }
        if (expect_.flushed !== undefined) expect(run.flushed).toEqual(expect_.flushed);
      });
    }
  });
});
