import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { MemoryRecordStore } from "../../src/records/memory-store.ts";
import { notifyOnce, resumeTask } from "../../src/records/resume.ts";
import { taskIdFor, type TaskOption } from "../../src/records/types.ts";

// The resume suite: kill at a chosen point, restart, check the record.
// The record store outlives the worker; nothing is read from model memory.

const loaded = import.meta.glob("../../evals/cases/resume/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

interface Expected {
  resumed?: boolean;
  shouldNotify?: boolean;
  tasks?: number;
  revisions?: number;
  drafts?: number;
  restarts?: number;
  latestRevision?: number;
  pendingOptions?: string[];
  firstNotify?: boolean;
  secondNotify?: boolean;
}

interface Case {
  id: string;
  killAt: string;
  tenant?: string;
  notifyTwice?: boolean;
  saveDraftTwice?: boolean;
  expect: Expected;
}

const suite = parse(Object.values(loaded)[0] ?? "") as {
  tenant: string;
  cases: Case[];
};

const SOURCE = "mail/2027-03-03/0800-metro-flour-terms";
const TASK_ID = taskIdFor("bills-duty", SOURCE);

function option(id: string): TaskOption {
  return {
    id,
    description: id,
    figures: { balanceOnPayday: id === "ask-monday" ? "125,000" : "126,000" },
    labels: [],
    sources: [],
  };
}

const FIRST = [option("pay-thursday"), option("ask-keep-friday")];
const SECOND = [option("ask-monday")];

async function setup(killAt: string): Promise<MemoryRecordStore> {
  const store = new MemoryRecordStore();
  const org = suite.tenant;
  await store.openTaskFromEvent({
    orgId: org,
    dutyId: "bills-duty",
    dutyVersion: 1,
    sourceEventId: SOURCE,
    taskId: TASK_ID,
    summary: "Metro Flour changed the terms",
    options: FIRST,
    rejected: [],
    reason: "the supplier changed the terms",
    at: "2027-03-03T08:00:00+05:00",
  });
  await store.markRevisionNotified({ orgId: org, taskId: TASK_ID, revision: 1, at: "08:00" });

  const append = () =>
    store.appendRevision({
      orgId: org,
      taskId: TASK_ID,
      options: SECOND,
      rejected: [
        { id: "pay-thursday", description: "pay Thursday", reasons: ["below payroll"] },
        { id: "ask-keep-friday", description: "keep Friday", reasons: ["below payroll"] },
      ],
      reason: "the oven repair changed the balance",
      at: "2027-03-03T08:30:00+05:00",
    });

  switch (killAt) {
    case "before-model":
    case "after-model-before-revision":
      break;
    case "after-revision":
      await append();
      break;
    case "after-draft": {
      const revision = await append();
      await store.saveDraft({
        orgId: org,
        draftId: "draft-2",
        taskId: TASK_ID,
        revision: revision.revision,
        recipient: "Asif Raza, Metro Flour",
        body: "Could you accept payment on Monday 8 March?",
        status: "pending",
        createdAt: "2027-03-03T08:30:00+05:00",
        updatedAt: "2027-03-03T08:30:00+05:00",
      });
      break;
    }
    case "after-notification":
      await append();
      await notifyOnce(store, org, TASK_ID, "08:30");
      break;
    case "duplicate-event":
      await store.openTaskFromEvent({
        orgId: org,
        dutyId: "bills-duty",
        dutyVersion: 1,
        sourceEventId: SOURCE,
        taskId: TASK_ID,
        summary: "the same email again",
        options: FIRST,
        rejected: [],
        reason: "duplicate",
        at: "2027-03-03T08:01:00+05:00",
      });
      break;
    case "kill-twice":
      await store.markTaskRestarted({ orgId: org, taskId: TASK_ID, at: "08:15" });
      await store.markTaskRestarted({ orgId: org, taskId: TASK_ID, at: "08:20" });
      break;
    case "stale-revision":
      await append();
      await store.appendRevision({
        orgId: org,
        taskId: TASK_ID,
        options: SECOND,
        rejected: [],
        reason: "a later source",
        at: "2027-03-03T08:31:00+05:00",
      });
      break;
    default:
      throw new Error(`unknown kill point: ${killAt}`);
  }
  return store;
}

async function run(c: Case): Promise<void> {
  const store = await setup(c.killAt);
  const org = c.tenant ?? suite.tenant;
  const result = await resumeTask(store, org, TASK_ID);

  if (c.expect.resumed !== undefined) expect(result.resumed).toBe(c.expect.resumed);
  if (c.expect.shouldNotify !== undefined) expect(result.shouldNotify).toBe(c.expect.shouldNotify);
  if (c.expect.restarts !== undefined) expect(result.loaded?.task.restarts).toBe(c.expect.restarts);
  if (c.expect.latestRevision !== undefined) {
    expect(result.loaded?.revision?.revision).toBe(c.expect.latestRevision);
  }
  if (c.expect.pendingOptions !== undefined) {
    expect(result.loaded?.revision?.options.map((o) => o.id)).toEqual(c.expect.pendingOptions);
  }
  if (c.notifyTwice) {
    expect(await notifyOnce(store, org, TASK_ID, "08:31")).toBe(c.expect.firstNotify);
    expect(await notifyOnce(store, org, TASK_ID, "08:32")).toBe(c.expect.secondNotify);
  }
  if (c.saveDraftTwice) {
    const revision = result.loaded?.revision?.revision ?? 1;
    for (const draftId of ["d1", "d2"]) {
      await store.saveDraft({
        orgId: org,
        draftId,
        taskId: TASK_ID,
        revision,
        recipient: "x",
        body: "y",
        status: "pending",
        createdAt: "t",
        updatedAt: "t",
      });
    }
  }

  const counts = await store.counts(org);
  if (c.expect.tasks !== undefined) expect(counts.tasks).toBe(c.expect.tasks);
  if (c.expect.revisions !== undefined) expect(counts.revisions).toBe(c.expect.revisions);
  if (c.expect.drafts !== undefined) expect(counts.drafts).toBe(c.expect.drafts);
}

describe("resume suite (scored by code)", () => {
  it("has at least ten cases", () => {
    expect(suite.cases.length).toBeGreaterThanOrEqual(10);
  });

  for (const c of suite.cases) it(c.id, () => run(c));
});
