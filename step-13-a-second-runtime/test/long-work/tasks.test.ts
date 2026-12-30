import { describe, expect, it } from "vitest";
import {
  getJobStatus,
  MemoryTaskStore,
  startCloseTask,
  updateTaskStatus,
} from "../../src/long-work/tasks";
import type { WorkflowStarter } from "../../src/start-once";

function fakeWorkflows(opts?: {
  onCreate?: (id: string, params?: Record<string, unknown>) => void;
}): WorkflowStarter & { created: Array<{ id: string; params?: Record<string, unknown> }> } {
  const created: Array<{ id: string; params?: Record<string, unknown> }> = [];
  return {
    created,
    async create(id, params) {
      opts?.onCreate?.(id, params);
      created.push({ id, params });
      return { id, status: "running" as const };
    },
    async get(id) {
      return { id, status: "running" as const };
    },
  };
}

describe("start_close task handle", () => {
  it("returns a task handle at once and starts the Workflow with the tenant envelope", async () => {
    const store = new MemoryTaskStore();
    const workflows = fakeWorkflows();
    const result = await startCloseTask({
      companyId: "co-a",
      userId: "alice",
      period: "2026-10",
      workflows,
      store,
    });
    expect(result.taskId).toBe("company_co-a_close_2026-10");
    expect(result.created).toBe(true);
    expect(result.status).toBe("running");
    expect(result.envelope).toEqual({
      companyId: "co-a",
      userId: "alice",
      period: "2026-10",
      startedBy: "alice",
    });
    expect(workflows.created).toHaveLength(1);
    expect(workflows.created[0]?.params).toMatchObject({
      companyId: "co-a",
      period: "2026-10",
      startedBy: "alice",
    });
    const row = await store.get(result.taskId);
    expect(row?.companyId).toBe("co-a");
    expect(row?.startedBy).toBe("alice");
  });

  it("is idempotent: a second start reuses the same handle", async () => {
    const store = new MemoryTaskStore();
    const workflows = fakeWorkflows();
    const a = await startCloseTask({
      companyId: "co-a",
      userId: "alice",
      period: "2026-10",
      workflows,
      store,
    });
    const b = await startCloseTask({
      companyId: "co-a",
      userId: "alice",
      period: "2026-10",
      workflows,
      store,
    });
    expect(b.taskId).toBe(a.taskId);
    expect(b.created).toBe(true);
  });
});

describe("get_job_status", () => {
  it("reports the same status for the right company only", async () => {
    const store = new MemoryTaskStore();
    const workflows = fakeWorkflows();
    const started = await startCloseTask({
      companyId: "co-a",
      userId: "alice",
      period: "2026-10",
      workflows,
      store,
    });
    await updateTaskStatus({
      taskId: started.taskId,
      companyId: "co-a",
      store,
      status: "waiting_for_you",
      summary: "3 open questions",
    });

    const mine = await getJobStatus({
      taskId: started.taskId,
      companyId: "co-a",
      store,
    });
    expect(mine.ok).toBe(true);
    expect(mine.status).toBe("waiting_for_you");
    expect(mine.period).toBe("2026-10");

    const other = await getJobStatus({
      taskId: started.taskId,
      companyId: "co-b",
      store,
    });
    expect(other.ok).toBe(false);
    expect(other.error).toMatch(/for this company/);
  });

  it("refuses an unknown handle without leaking existence across companies", async () => {
    const store = new MemoryTaskStore();
    const missing = await getJobStatus({
      taskId: "not-a-real-handle-xyz",
      companyId: "co-a",
      store,
    });
    expect(missing.ok).toBe(false);
    // A well-formed handle for another company is also refused.
    const foreign = await getJobStatus({
      taskId: "company_co-b_close_2026-10",
      companyId: "co-a",
      store,
    });
    expect(foreign.ok).toBe(false);
  });

  it("refuses a cross-tenant status update", async () => {
    const store = new MemoryTaskStore();
    const workflows = fakeWorkflows();
    const started = await startCloseTask({
      companyId: "co-a",
      userId: "alice",
      period: "2026-10",
      workflows,
      store,
    });
    const updated = await updateTaskStatus({
      taskId: started.taskId,
      companyId: "co-b",
      store,
      status: "complete",
    });
    expect(updated).toBeNull();
    const row = await store.get(started.taskId);
    expect(row?.status).toBe("running");
  });
});
