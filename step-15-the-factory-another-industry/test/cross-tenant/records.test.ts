import { describe, expect, it } from "vitest";
import { MemoryRecordStore } from "../../src/records/memory-store.ts";
import { taskIdFor, type OpenTaskInput } from "../../src/records/types.ts";

// Step 4 cross-tenant suite: the new record tables obey the same wall.
// Crescent Sweets has its own Metro Flour and its own MF-2291; the identical
// invoice number and task ID must never satisfy a Sunrise lookup.

const SUNRISE = "org:sunrise-bakery";
const CRESCENT = "org:crescent-sweets";

const SOURCE = "mail/2027-03-03/0800-metro-flour-terms";

function input(orgId: string, summary: string): OpenTaskInput {
  return {
    orgId,
    dutyId: "bills-duty",
    dutyVersion: 1,
    sourceEventId: SOURCE,
    taskId: taskIdFor("bills-duty", SOURCE),
    summary,
    options: [],
    rejected: [],
    reason: "test",
    at: "2027-03-03T08:00:00+05:00",
  };
}

describe("cross-tenant: the record", () => {
  it("the same event ID and task ID in two tenants are two rows", async () => {
    const store = new MemoryRecordStore();
    await store.openTaskFromEvent(input(SUNRISE, "Sunrise's MF-2291"));
    await store.openTaskFromEvent(input(CRESCENT, "Crescent's MF-2291"));
    const taskId = taskIdFor("bills-duty", SOURCE);
    expect((await store.loadTask(SUNRISE, taskId))?.task.summary).toBe("Sunrise's MF-2291");
    expect((await store.loadTask(CRESCENT, taskId))?.task.summary).toBe("Crescent's MF-2291");
  });

  it("a duplicate only dedupes inside its own tenant", async () => {
    const store = new MemoryRecordStore();
    await store.openTaskFromEvent(input(SUNRISE, "one"));
    await store.openTaskFromEvent(input(SUNRISE, "one"));
    await store.openTaskFromEvent(input(CRESCENT, "two"));
    expect(await store.counts(SUNRISE)).toMatchObject({ tasks: 1, revisions: 1 });
    expect(await store.counts(CRESCENT)).toMatchObject({ tasks: 1, revisions: 1 });
  });

  it("lists and counts never cross the org", async () => {
    const store = new MemoryRecordStore();
    await store.openTaskFromEvent(input(SUNRISE, "hers"));
    expect((await store.listTasks(SUNRISE)).map((t) => t.summary)).toEqual(["hers"]);
    expect(await store.listTasks(CRESCENT)).toEqual([]);
    expect(await store.counts(CRESCENT)).toEqual({ tasks: 0, revisions: 0, drafts: 0 });
  });

  it("cannot append to, draft into or notify another tenant's task", async () => {
    const store = new MemoryRecordStore();
    const opened = await store.openTaskFromEvent(input(SUNRISE, "hers"));
    await expect(
      store.appendRevision({
        orgId: CRESCENT,
        taskId: opened.task.taskId,
        options: [],
        rejected: [],
        reason: "stolen",
        at: "t",
      }),
    ).rejects.toThrow(/tenant/);
    await expect(
      store.saveDraft({
        orgId: CRESCENT,
        draftId: "d",
        taskId: opened.task.taskId,
        revision: 1,
        recipient: "x",
        body: "y",
        status: "pending",
        createdAt: "t",
        updatedAt: "t",
      }),
    ).rejects.toThrow(/tenant/);
    await store.markRevisionNotified({
      orgId: CRESCENT,
      taskId: opened.task.taskId,
      revision: 1,
      at: "t",
    });
    expect((await store.loadTask(SUNRISE, opened.task.taskId))?.revision?.notifiedAt).toBeUndefined();
  });

  it("refuses a tenant that is not an org from identity", async () => {
    const store = new MemoryRecordStore();
    await expect(store.listTasks("sunrise-bakery")).rejects.toThrow(/identity/);
    await expect(store.listTasks("")).rejects.toThrow(/identity/);
  });
});
