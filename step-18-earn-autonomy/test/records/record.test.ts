import { describe, expect, it } from "vitest";
import { MemoryRecordStore } from "../../src/records/memory-store.ts";
import { NeonRecordStore } from "../../src/records/neon-store.ts";
import { memoryTenantSql } from "../../src/records/tenant-sql.ts";
import { onBankRow, startFromRecord } from "../../src/records/resume.ts";
import { taskIdFor, type OpenTaskInput, type TaskOption } from "../../src/records/types.ts";

type Row = Record<string, unknown>;

const SUNRISE = "org:sunrise-bakery";
const CRESCENT = "org:crescent-sweets";

function openInput(orgId: string, at = "2027-03-03T08:00:00+05:00"): OpenTaskInput {
  return {
    orgId,
    dutyId: "bills-duty",
    dutyVersion: 3,
    sourceEventId: "mail/2027-03-03/0800-metro-flour-terms",
    taskId: taskIdFor("bills-duty", "mail/2027-03-03/0800-metro-flour-terms"),
    summary: "Metro Flour moved MF-2291's date to Thursday",
    options: [
      {
        id: "pay-thursday",
        description: "pay MF-2291 on Thursday",
        figures: { balanceOnPayday: "126,000" },
        labels: [],
        sources: ["bank/2027-03-03/opening", "doc/mf-2291"],
      },
    ],
    rejected: [],
    reason: "the supplier changed the terms",
    at,
  };
}

function tableOf(text: string): string | null {
  const match =
    /insert into (\w+)/.exec(text) ??
    /update (\w+)/.exec(text) ??
    /from (\w+)/.exec(text);
  return match?.[1] ?? null;
}

function buildRow(table: string, params: unknown[]): Row {
  switch (table) {
    case "duties":
      return {
        org_id: params[0], duty_id: params[1], name: params[2], version: params[3],
        status: params[4], owner_id: params[5], created_at: params[6], updated_at: params[7],
      };
    case "event_keys":
      return {
        org_id: params[0], duty_id: params[1], source_event_id: params[2],
        task_id: params[3], claimed_at: params[4],
      };
    case "tasks":
      return {
        org_id: params[0], task_id: params[1], duty_id: params[2], duty_version: params[3],
        event_key: params[4], status: "awaiting_decision", summary: params[5],
        opened_at: params[6], updated_at: params[6], restarts: 0,
      };
    case "task_revisions": {
      const first = params.length === 6;
      return {
        org_id: params[0], task_id: params[1], revision: first ? 1 : params[2],
        options: first ? params[2] : params[3],
        rejected: first ? params[3] : params[4],
        draft_id: first ? null : params[5],
        reason: first ? params[4] : params[6],
        stale_at: null, notified_at: null,
        created_at: first ? params[5] : params[7],
      };
    }
    case "drafts":
      return {
        org_id: params[0], draft_id: params[1], task_id: params[2], revision: params[3],
        recipient: params[4], body: params[5], status: params[6],
        created_at: params[7], updated_at: params[8],
      };
    default:
      return {};
  }
}

/** A fake Neon where the session tenant is the RLS rule on every table. */
function fakeNeon(seed: { tasks?: Row[]; revisions?: Row[]; drafts?: Row[]; eventKeys?: Row[] } = {}) {
  const tables: Record<string, Row[]> = {
    duties: [],
    event_keys: seed.eventKeys ?? [],
    tasks: seed.tasks ?? [],
    task_revisions: seed.revisions ?? [],
    drafts: seed.drafts ?? [],
  };
  const statements: Array<{ text: string; params: unknown[] }> = [];

  const tenant = memoryTenantSql(async (org, text, params) => {
    statements.push({ text, params });
    // Fail closed: the tenant from identity is the first parameter, always.
    if (params[0] !== org) throw new Error(`unscoped statement for ${org}: ${text}`);

    if (/as tasks/.test(text)) {
      const count = (table: string) => tables[table]!.filter((row) => row.org_id === org).length;
      return [{ tasks: count("tasks"), revisions: count("task_revisions"), drafts: count("drafts") }];
    }

    const table = tableOf(text);
    if (!table || !tables[table]) return [];
    const visible = tables[table]!.filter((row) => row.org_id === org); // RLS

    if (/^\s*insert/i.test(text)) {
      if (table === "event_keys" &&
          visible.some((row) => row.duty_id === params[1] && row.source_event_id === params[2])) {
        return [];
      }
      if (table === "tasks" && visible.some((row) => row.task_id === params[1])) return [];
      if (table === "drafts" &&
          visible.some((row) => row.task_id === params[2] && row.revision === params[3])) {
        return [];
      }
      const row = buildRow(table, params);
      tables[table]!.push(row);
      return [{ ...row }];
    }

    if (/^\s*update/i.test(text)) {
      const filters = [...text.matchAll(/(\w+)\s*=\s*\$(\d+)/g)].map((m) => ({
        column: m[1]!,
        index: Number(m[2]!) - 1,
      }));
      const rows = visible.filter((row) => filters.every((f) => row[f.column] === params[f.index]));
      const changed: Row[] = [];
      for (const row of rows) {
        if (table === "tasks" && /restarts\s*=\s*restarts\s*\+\s*1/.test(text)) {
          row.restarts = Number(row.restarts) + 1;
          row.updated_at = params[2];
        } else if (table === "tasks") {
          row.status = "awaiting_decision";
          row.updated_at = params[2];
        } else if (table === "task_revisions" && /stale_at\s*=/.test(text)) {
          row.stale_at = params[2];
        } else if (table === "task_revisions") {
          row.notified_at = row.notified_at ?? params[3];
        } else if (table === "drafts" && /status\s*=\s*'discarded'/.test(text)) {
          row.status = "discarded";
          row.updated_at = params[2];
        }
        changed.push({ ...row });
      }
      return /returning/i.test(text) ? changed : [];
    }

    const filters = [...text.matchAll(/(\w+)\s*=\s*\$(\d+)/g)].map((m) => ({
      column: m[1]!,
      index: Number(m[2]!) - 1,
    }));
    let rows = visible.filter((row) => filters.every((f) => row[f.column] === params[f.index]));
    if (/order by revision desc/i.test(text)) {
      rows = [...rows].sort((a, b) => Number(b.revision) - Number(a.revision));
    }
    if (/limit 1/i.test(text)) rows = rows.slice(0, 1);
    return rows.map((row) => ({ ...row }));
  });

  return { tenant, tables, statements };
}

describe("the record in memory", () => {
  it("opens one task per event and resumes on a duplicate", async () => {
    const store = new MemoryRecordStore();
    const first = await store.openTaskFromEvent(openInput(SUNRISE));
    expect(first.created).toBe(true);
    const again = await store.openTaskFromEvent(openInput(SUNRISE, "2027-03-03T08:01:00+05:00"));
    expect(again.created).toBe(false);
    expect((await store.counts(SUNRISE)).tasks).toBe(1);
    expect((await store.counts(SUNRISE)).revisions).toBe(1);
  });

  it("keeps the same invoice number apart for two tenants", async () => {
    const store = new MemoryRecordStore();
    await store.openTaskFromEvent(openInput(SUNRISE));
    await store.openTaskFromEvent({ ...openInput(CRESCENT), summary: "Crescent's own MF-2291" });
    const taskId = taskIdFor("bills-duty", "mail/2027-03-03/0800-metro-flour-terms");
    expect((await store.loadTask(SUNRISE, taskId))?.task.summary).toContain("Metro Flour moved");
    expect((await store.loadTask(CRESCENT, taskId))?.task.summary).toContain("Crescent's own");
    expect(await store.loadTask("org:other-shop", taskId)).toBeNull();
  });

  it("appends a revision and keeps one draft per task revision", async () => {
    const store = new MemoryRecordStore();
    const opened = await store.openTaskFromEvent(openInput(SUNRISE));
    const second = await store.appendRevision({
      orgId: SUNRISE,
      taskId: opened.task.taskId,
      options: [],
      rejected: [{ id: "pay-thursday", description: "pay", reasons: ["below payroll"] }],
      reason: "the oven repair changed the balance",
      at: "2027-03-03T08:30:00+05:00",
    });
    expect(second.revision).toBe(2);
    const draft = {
      orgId: SUNRISE,
      draftId: "draft-1",
      taskId: opened.task.taskId,
      revision: 2,
      recipient: "Asif Raza, Metro Flour",
      body: "Could you accept payment on Monday 8 March?",
      status: "pending" as const,
      createdAt: "2027-03-03T08:30:00+05:00",
      updatedAt: "2027-03-03T08:30:00+05:00",
    };
    await store.saveDraft(draft);
    await store.saveDraft({ ...draft, draftId: "draft-2" });
    expect((await store.counts(SUNRISE)).drafts).toBe(1);
    expect((await store.loadTask(SUNRISE, opened.task.taskId))?.draft?.draftId).toBe("draft-1");
  });

  it("marks a revision notified once and counts restarts", async () => {
    const store = new MemoryRecordStore();
    const opened = await store.openTaskFromEvent(openInput(SUNRISE));
    await store.markRevisionNotified({ orgId: SUNRISE, taskId: opened.task.taskId, revision: 1, at: "08:00" });
    await store.markRevisionNotified({ orgId: SUNRISE, taskId: opened.task.taskId, revision: 1, at: "08:15" });
    await store.markTaskRestarted({ orgId: SUNRISE, taskId: opened.task.taskId, at: "08:15" });
    const loaded = await store.loadTask(SUNRISE, opened.task.taskId);
    expect(loaded?.revision?.notifiedAt).toBe("08:00");
    expect(loaded?.task.restarts).toBe(1);
  });

  it("loads the record before it calls the model", async () => {
    const store = new MemoryRecordStore();
    const opened = await store.openTaskFromEvent(openInput(SUNRISE));
    let calls = 0;
    let seen: string | undefined;
    const result = await startFromRecord(store, SUNRISE, opened.task.taskId, async (loaded) => {
      calls += 1;
      seen = loaded.revision?.options[0]?.id;
      return "model work";
    });
    expect(result.started).toBe(true);
    expect(result.result).toBe("model work");
    expect(calls).toBe(1);
    expect(seen).toBe("pay-thursday");
  });

  it("never calls the model when the tenant has no such task", async () => {
    const store = new MemoryRecordStore();
    let calls = 0;
    const result = await startFromRecord(store, SUNRISE, "task:missing", async () => {
      calls += 1;
      return "should not run";
    });
    expect(result.started).toBe(false);
    expect(calls).toBe(0);
  });

  it("a bank row stales earlier revisions and voids their approvals", async () => {
    const store = new MemoryRecordStore();
    const opened = await store.openTaskFromEvent(openInput(SUNRISE));
    await store.markRevisionNotified({
      orgId: SUNRISE,
      taskId: opened.task.taskId,
      revision: 1,
      at: "08:00",
    });
    const second = await store.appendRevision({
      orgId: SUNRISE,
      taskId: opened.task.taskId,
      options: [],
      rejected: [],
      reason: "first revision of the options",
      at: "08:20",
    });
    await store.saveDraft({
      orgId: SUNRISE,
      draftId: "approved-1",
      taskId: opened.task.taskId,
      revision: second.revision,
      recipient: "Asif Raza, Metro Flour",
      body: "Can we keep Friday?",
      status: "approved",
      createdAt: "08:20",
      updatedAt: "08:20",
    });

    const monday: TaskOption = {
      id: "ask-monday",
      description: "ask Metro Flour to accept payment on Monday 8 March",
      figures: { projectedAfterPayment: "41,000" },
      labels: [],
      sources: [],
    };
    const result = await onBankRow({
      store,
      orgId: SUNRISE,
      taskId: opened.task.taskId,
      at: "08:30",
      correction: {
        options: [monday],
        rejected: [{ id: "pay-thursday", description: "pay Thursday", reasons: ["below payroll"] }],
        reason: "the oven repair changed the balance",
      },
    });

    expect(result.staleRevisions).toBe(2);
    expect(result.voidedDrafts).toBe(1);
    expect(result.revision?.revision).toBe(3);
    const loaded = await store.loadTask(SUNRISE, opened.task.taskId);
    expect(loaded?.revision?.revision).toBe(3);
    expect(loaded?.revision?.options.map((o) => o.id)).toEqual(["ask-monday"]);
    expect(loaded?.draft).toBeNull();
  });

  it("another tenant cannot stale or void Sunrise's task", async () => {
    const store = new MemoryRecordStore();
    const opened = await store.openTaskFromEvent(openInput(SUNRISE));
    const result = await onBankRow({
      store,
      orgId: CRESCENT,
      taskId: opened.task.taskId,
      at: "08:30",
    });
    expect(result.staleRevisions).toBe(0);
    expect(result.voidedDrafts).toBe(0);
    expect((await store.loadTask(SUNRISE, opened.task.taskId))?.revision?.staleAt).toBeUndefined();
  });

});

describe("the record in Neon (fake transaction, real SQL shape)", () => {
  it("reads a task only through its own tenant", async () => {
    const fake = fakeNeon({
      tasks: [{
        org_id: SUNRISE, task_id: "task-1", duty_id: "bills-duty", duty_version: 1,
        event_key: "k", status: "awaiting_decision", summary: "Sunrise only",
        opened_at: "t", updated_at: "t", restarts: 0,
      }],
      revisions: [{
        org_id: SUNRISE, task_id: "task-1", revision: 1, options: [], rejected: [],
        draft_id: null, reason: "r", stale_at: null, notified_at: null, created_at: "t",
      }],
    });
    const store = new NeonRecordStore(fake.tenant);
    expect((await store.loadTask(SUNRISE, "task-1"))?.task.summary).toBe("Sunrise only");
    expect(await store.loadTask(CRESCENT, "task-1")).toBeNull();
    expect(fake.statements.every((s) => s.params[0] === SUNRISE || s.params[0] === CRESCENT)).toBe(true);
  });

  it("writes a task and its first revision in one tenant transaction", async () => {
    const fake = fakeNeon();
    const store = new NeonRecordStore(fake.tenant);
    const result = await store.openTaskFromEvent(openInput(SUNRISE));
    expect(result.created).toBe(true);
    expect(fake.tables.tasks).toHaveLength(1);
    expect(fake.tables.task_revisions).toHaveLength(1);
    const duplicate = await store.openTaskFromEvent(openInput(SUNRISE));
    expect(duplicate.created).toBe(false);
    expect(fake.tables.tasks).toHaveLength(1);
  });

  it("counts only the rows visible to the tenant", async () => {
    const fake = fakeNeon();
    const store = new NeonRecordStore(fake.tenant);
    await store.openTaskFromEvent(openInput(SUNRISE));
    await store.openTaskFromEvent(openInput(CRESCENT));
    expect(await store.counts(SUNRISE)).toEqual({ tasks: 1, revisions: 1, drafts: 0 });
    expect(await store.counts(CRESCENT)).toEqual({ tasks: 1, revisions: 1, drafts: 0 });
  });
});

const migrations = import.meta.glob("../../migrations/0048*.sql", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

describe("the migration", () => {
  const sql = Object.values(migrations)[0] ?? "";

  it("creates every record table with org_id", () => {
    for (const table of ["duties", "event_keys", "tasks", "task_revisions", "drafts"]) {
      expect(sql).toMatch(new RegExp(`create table if not exists ${table}\\s*\\(`));
    }
    expect((sql.match(/org_id\s+text not null/g) ?? []).length).toBeGreaterThanOrEqual(5);
  });

  it("forces row-level security on every one", () => {
    for (const table of ["duties", "event_keys", "tasks", "task_revisions", "drafts"]) {
      expect(sql).toContain(`alter table ${table} force row level security;`);
    }
    expect((sql.match(/current_setting\('app\.current_company_id', true\)/g) ?? []).length).toBeGreaterThanOrEqual(10);
  });
});
