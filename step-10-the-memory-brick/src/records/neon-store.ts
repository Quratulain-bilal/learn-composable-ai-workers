import {
  type AmbientTask,
  type Draft,
  type InboxEntry,
  type LoadedTask,
  type OpenTaskInput,
  type OpenTaskResult,
  type RecordStore,
  type RejectedOption,
  type SaveAlertInput,
  type SaveAlertResult,
  type TaskOption,
  type TaskRevision,
} from "./types.ts";
import { assertTenant, type TenantQuery, type TenantSql } from "./tenant-sql.ts";

/**
 * The new tables in Ledger Desk's Neon books (migrations/0047). Every
 * statement runs inside `tenant(orgId, ...)`, which sets the RLS context from
 * identity, and every statement also carries org_id as its first parameter -
 * RLS is the wall, the parameter is the second lock.
 */

type Row = Record<string, unknown>;

function asArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (typeof value === "string") return JSON.parse(value) as T[];
  return [];
}

function toTask(row: Row | undefined): AmbientTask {
  if (!row) throw new Error("the task insert returned no row");
  return {
    orgId: String(row.org_id),
    taskId: String(row.task_id),
    dutyId: String(row.duty_id),
    dutyVersion: Number(row.duty_version),
    eventKey: String(row.event_key),
    status: String(row.status) as AmbientTask["status"],
    summary: String(row.summary),
    openedAt: String(row.opened_at),
    updatedAt: String(row.updated_at),
    restarts: Number(row.restarts ?? 0),
  };
}

function toRevision(row: Row | undefined): TaskRevision {
  if (!row) throw new Error("the task revision insert returned no row");
  return {
    orgId: String(row.org_id),
    taskId: String(row.task_id),
    revision: Number(row.revision),
    options: asArray<TaskOption>(row.options),
    rejected: asArray<RejectedOption>(row.rejected),
    ...(row.draft_id == null ? {} : { draftId: String(row.draft_id) }),
    reason: String(row.reason),
    ...(row.stale_at == null ? {} : { staleAt: String(row.stale_at) }),
    ...(row.notified_at == null ? {} : { notifiedAt: String(row.notified_at) }),
    createdAt: String(row.created_at),
  };
}

function toDraft(row: Row | undefined): Draft {
  if (!row) throw new Error("the draft insert returned no row");
  return {
    orgId: String(row.org_id),
    draftId: String(row.draft_id),
    taskId: String(row.task_id),
    revision: Number(row.revision),
    recipient: String(row.recipient),
    body: String(row.body),
    status: String(row.status) as Draft["status"],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

const TASK_COLUMNS = `org_id, task_id, duty_id, duty_version, event_key, status,
       summary, opened_at, updated_at, restarts`;
const REVISION_COLUMNS = `org_id, task_id, revision, options, rejected, draft_id,
       reason, stale_at, notified_at, created_at`;
const DRAFT_COLUMNS = `org_id, draft_id, task_id, revision, recipient, body,
       status, created_at, updated_at`;

export class NeonRecordStore implements RecordStore {
  constructor(private readonly tenant: TenantSql) {}

  private async run<T>(orgId: string, work: (query: TenantQuery) => Promise<T>): Promise<T> {
    assertTenant(orgId);
    return this.tenant(orgId, work);
  }

  async openTaskFromEvent(input: OpenTaskInput): Promise<OpenTaskResult> {
    return this.run(input.orgId, async (query) => {
      const claimed = await query<Row>(
        `insert into event_keys (org_id, duty_id, source_event_id, task_id, claimed_at)
         values ($1, $2, $3, $4, $5::timestamptz)
         on conflict (org_id, duty_id, source_event_id) do nothing
         returning task_id`,
        [input.orgId, input.dutyId, input.sourceEventId, input.taskId, input.at],
      );

      if (claimed.length === 0) {
        const existing = await query<Row>(
          `select task_id from event_keys
            where org_id = $1 and duty_id = $2 and source_event_id = $3`,
          [input.orgId, input.dutyId, input.sourceEventId],
        );
        const taskId = existing[0]?.task_id;
        if (taskId == null) throw new Error("the event key exists without a task");
        const task = await query<Row>(
          `select ${TASK_COLUMNS} from tasks where org_id = $1 and task_id = $2`,
          [input.orgId, String(taskId)],
        );
        const revision = await query<Row>(
          `select ${REVISION_COLUMNS} from task_revisions
            where org_id = $1 and task_id = $2 order by revision desc limit 1`,
          [input.orgId, String(taskId)],
        );
        return {
          created: false,
          task: toTask(task[0]),
          revision: toRevision(revision[0]),
        };
      }

      const task = await query<Row>(
        `insert into tasks
           (org_id, task_id, duty_id, duty_version, event_key, status, summary,
            opened_at, updated_at, restarts)
         values ($1, $2, $3, $4, $5, 'awaiting_decision', $6,
                 $7::timestamptz, $7::timestamptz, 0)
         returning ${TASK_COLUMNS}`,
        [
          input.orgId,
          input.taskId,
          input.dutyId,
          input.dutyVersion,
          `${input.dutyId}|${input.sourceEventId}`,
          input.summary,
          input.at,
        ],
      );

      const revision = await query<Row>(
        `insert into task_revisions
           (org_id, task_id, revision, options, rejected, reason, created_at)
         values ($1, $2, 1, $3::jsonb, $4::jsonb, $5, $6::timestamptz)
         returning ${REVISION_COLUMNS}`,
        [
          input.orgId,
          input.taskId,
          JSON.stringify(input.options),
          JSON.stringify(input.rejected),
          input.reason,
          input.at,
        ],
      );

      return { created: true, task: toTask(task[0]), revision: toRevision(revision[0]) };
    });
  }

  async appendRevision(input: {
    orgId: string;
    taskId: string;
    options: readonly TaskOption[];
    rejected: readonly RejectedOption[];
    reason: string;
    draftId?: string;
    at: string;
  }): Promise<TaskRevision> {
    return this.run(input.orgId, async (query) => {
      const task = await query<Row>(
        `select task_id from tasks where org_id = $1 and task_id = $2 for update`,
        [input.orgId, input.taskId],
      );
      if (task.length === 0) throw new Error("no task with that ID for this tenant");

      const next = await query<Row>(
        `select coalesce(max(revision), 0) + 1 as next from task_revisions
          where org_id = $1 and task_id = $2`,
        [input.orgId, input.taskId],
      );
      const number = Number(next[0]?.next ?? 1);

      const rows = await query<Row>(
        `insert into task_revisions
           (org_id, task_id, revision, options, rejected, draft_id, reason, created_at)
         values ($1, $2, $3, $4::jsonb, $5::jsonb, $6, $7, $8::timestamptz)
         returning ${REVISION_COLUMNS}`,
        [
          input.orgId,
          input.taskId,
          number,
          JSON.stringify(input.options),
          JSON.stringify(input.rejected),
          input.draftId ?? null,
          input.reason,
          input.at,
        ],
      );
      await query(
        `update tasks set status = 'awaiting_decision', updated_at = $3::timestamptz
          where org_id = $1 and task_id = $2`,
        [input.orgId, input.taskId, input.at],
      );
      return toRevision(rows[0]);
    });
  }

  async saveDraft(draft: Draft): Promise<Draft> {
    return this.run(draft.orgId, async (query) => {
      const rows = await query<Row>(
        `insert into drafts
           (org_id, draft_id, task_id, revision, recipient, body, status, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8::timestamptz, $9::timestamptz)
         on conflict (org_id, task_id, revision) do nothing
         returning ${DRAFT_COLUMNS}`,
        [
          draft.orgId,
          draft.draftId,
          draft.taskId,
          draft.revision,
          draft.recipient,
          draft.body,
          draft.status,
          draft.createdAt,
          draft.updatedAt,
        ],
      );
      if (rows[0]) return toDraft(rows[0]);
      const prior = await query<Row>(
        `select ${DRAFT_COLUMNS} from drafts
          where org_id = $1 and task_id = $2 and revision = $3`,
        [draft.orgId, draft.taskId, draft.revision],
      );
      return toDraft(prior[0]);
    });
  }

  async saveDraftWithEntry(
    draft: Draft,
    entry: InboxEntry,
  ): Promise<{ draft: Draft; entry: InboxEntry }> {
    if (
      draft.orgId !== entry.orgId ||
      draft.taskId !== entry.taskId ||
      draft.revision !== entry.revision
    ) {
      throw new Error("the inbox entry must belong to the draft's tenant, task and revision");
    }
    // One transaction: the draft and its inbox entry commit together or
    // neither does, so a crash between them leaves nothing half-written.
    return this.run(draft.orgId, async (query) => {
      const statements = [
        {
          text: `insert into drafts
           (org_id, draft_id, task_id, revision, recipient, body, status, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8::timestamptz, $9::timestamptz)
         on conflict (org_id, task_id, revision) do nothing`,
          params: [
            draft.orgId,
            draft.draftId,
            draft.taskId,
            draft.revision,
            draft.recipient,
            draft.body,
            draft.status,
            draft.createdAt,
            draft.updatedAt,
          ],
        },
        {
          text: `insert into inbox_entries (org_id, entry_id, task_id, revision, created_at)
         values ($1, $2, $3, $4, $5::timestamptz)
         on conflict (org_id, task_id, revision) do nothing`,
          params: [entry.orgId, entry.entryId, entry.taskId, entry.revision, entry.createdAt],
        },
        {
          text: `select ${DRAFT_COLUMNS} from drafts
          where org_id = $1 and task_id = $2 and revision = $3`,
          params: [draft.orgId, draft.taskId, draft.revision],
        },
        {
          text: `select org_id, entry_id, task_id, revision, created_at from inbox_entries
          where org_id = $1 and task_id = $2 and revision = $3`,
          params: [entry.orgId, entry.taskId, entry.revision],
        },
      ];

      let draftRows: Row[];
      let entryRows: Row[];
      if (typeof query.batch === "function") {
        const results = await query.batch<Row>(statements);
        draftRows = results[2] ?? [];
        entryRows = results[3] ?? [];
      } else {
        for (const s of statements.slice(0, 2)) await query(s.text, s.params);
        draftRows = await query<Row>(statements[2]!.text, statements[2]!.params);
        entryRows = await query<Row>(statements[3]!.text, statements[3]!.params);
      }

      const savedEntry = entryRows[0];
      if (!savedEntry) throw new Error("the inbox insert returned no row");
      return {
        draft: toDraft(draftRows[0]),
        entry: {
          orgId: String(savedEntry.org_id),
          entryId: String(savedEntry.entry_id),
          taskId: String(savedEntry.task_id),
          revision: Number(savedEntry.revision),
          createdAt: String(savedEntry.created_at),
        },
      };
    });
  }

  async saveAlert(input: SaveAlertInput): Promise<SaveAlertResult> {
    // Atomic per-branch: all writes for the alert commit together in one DB
    // transaction (Neon HTTP batch) or not at all.
    return this.run(input.draft.orgId, async (query) => {
      const draft = input.draft;
      const entry = input.entry;
      const draftInboxTail = [
        {
          text: `insert into drafts
           (org_id, draft_id, task_id, revision, recipient, body, status, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8::timestamptz, $9::timestamptz)
         on conflict (org_id, task_id, revision) do nothing`,
          params: [draft.orgId, draft.draftId, draft.taskId, draft.revision, draft.recipient, draft.body, draft.status, draft.createdAt, draft.updatedAt],
        },
        {
          text: `insert into inbox_entries (org_id, entry_id, task_id, revision, created_at)
         values ($1, $2, $3, $4, $5::timestamptz)
         on conflict (org_id, task_id, revision) do nothing`,
          params: [entry.orgId, entry.entryId, entry.taskId, entry.revision, entry.createdAt],
        },
        {
          text: `select ${DRAFT_COLUMNS} from drafts where org_id = $1 and task_id = $2 and revision = $3`,
          params: [draft.orgId, draft.taskId, draft.revision],
        },
        {
          text: `select org_id, entry_id, task_id, revision, created_at from inbox_entries where org_id = $1 and task_id = $2 and revision = $3`,
          params: [entry.orgId, entry.taskId, entry.revision],
        },
      ];

      const runBatch = async (statements: Array<{ text: string; params?: unknown[] }>): Promise<Row[][]> => {
        if (typeof query.batch === "function") return query.batch<Row>(statements);
        const out: Row[][] = [];
        for (const st of statements) out.push(await query<Row>(st.text, st.params ?? []));
        return out;
      };

      if (input.open) {
        const claimed = await query<Row>(
          `insert into event_keys (org_id, duty_id, source_event_id, task_id, claimed_at)
           values ($1, $2, $3, $4, $5::timestamptz)
           on conflict (org_id, duty_id, source_event_id) do nothing
           returning task_id`,
          [input.open.orgId, input.open.dutyId, input.open.sourceEventId, input.open.taskId, input.open.at],
        );

        if (claimed.length === 0) {
          const results = await runBatch([
            { text: `select ${TASK_COLUMNS} from tasks where org_id = $1 and task_id = (select task_id from event_keys where org_id = $1 and duty_id = $2 and source_event_id = $3)`, params: [input.open.orgId, input.open.dutyId, input.open.sourceEventId] },
            { text: `select ${REVISION_COLUMNS} from task_revisions where org_id = $1 and task_id = (select task_id from event_keys where org_id = $1 and duty_id = $2 and source_event_id = $3) order by revision desc limit 1`, params: [input.open.orgId, input.open.dutyId, input.open.sourceEventId] },
            ...draftInboxTail,
          ]);
          const taskRow = results[0]?.[0];
          const revisionRow = results[1]?.[0];
          const drafts = results[4] ?? [];
          const entries = results[5] ?? [];
          const savedEntry = entries[0];
          if (!savedEntry) throw new Error("the inbox insert returned no row");
          if (!taskRow || !revisionRow) throw new Error("the alert rows were not saved");
          return { created: false, task: toTask(taskRow), revision: toRevision(revisionRow), draft: toDraft(drafts[0]), entry: { orgId: String(savedEntry.org_id), entryId: String(savedEntry.entry_id), taskId: String(savedEntry.task_id), revision: Number(savedEntry.revision), createdAt: String(savedEntry.created_at) } };
        }

        const results = await runBatch([
          {
            text: `insert into tasks
                 (org_id, task_id, duty_id, duty_version, event_key, status, summary, opened_at, updated_at, restarts)
               values ($1, $2, $3, $4, $5, 'awaiting_decision', $6, $7::timestamptz, $7::timestamptz, 0)
               returning ${TASK_COLUMNS}`,
            params: [input.open.orgId, input.open.taskId, input.open.dutyId, input.open.dutyVersion, `${input.open.dutyId}|${input.open.sourceEventId}`, input.open.summary, input.open.at],
          },
          {
            text: `insert into task_revisions
                 (org_id, task_id, revision, options, rejected, reason, created_at)
               values ($1, $2, 1, $3::jsonb, $4::jsonb, $5, $6::timestamptz)
               returning ${REVISION_COLUMNS}`,
            params: [input.open.orgId, input.open.taskId, JSON.stringify(input.open.options), JSON.stringify(input.open.rejected), input.open.reason, input.open.at],
          },
          ...draftInboxTail,
        ]);
        const taskRow = results[0]?.[0];
        const revisionRow = results[1]?.[0];
        const drafts = results[4] ?? [];
        const entries = results[5] ?? [];
        const savedEntry = entries[0];
        if (!savedEntry) throw new Error("the inbox insert returned no row");
        if (!taskRow || !revisionRow) throw new Error("the alert rows were not saved");
        return { created: true, task: toTask(taskRow), revision: toRevision(revisionRow), draft: toDraft(drafts[0]), entry: { orgId: String(savedEntry.org_id), entryId: String(savedEntry.entry_id), taskId: String(savedEntry.task_id), revision: Number(savedEntry.revision), createdAt: String(savedEntry.created_at) } };
      }

      if (input.revision) {
        const rev = input.revision;
        const locked = await query<Row>(
          `select ${TASK_COLUMNS} from tasks where org_id = $1 and task_id = $2 for update`,
          [rev.orgId, rev.taskId],
        );
        if (locked.length === 0) throw new Error("no task with that ID for this tenant");
        const results = await runBatch([
          {
            text: `insert into task_revisions
               (org_id, task_id, revision, options, rejected, draft_id, reason, created_at)
             values ($1, $2, (select coalesce(max(revision), 0) + 1 from task_revisions where org_id = $1 and task_id = $2), $3::jsonb, $4::jsonb, $5, $6, $7::timestamptz)
             returning ${REVISION_COLUMNS}`,
            params: [rev.orgId, rev.taskId, JSON.stringify(rev.options), JSON.stringify(rev.rejected), rev.draftId ?? null, rev.reason, rev.at],
          },
          {
            text: `update tasks set status = 'awaiting_decision', updated_at = $3::timestamptz where org_id = $1 and task_id = $2 returning ${TASK_COLUMNS}`,
            params: [rev.orgId, rev.taskId, rev.at],
          },
          ...draftInboxTail,
        ]);
        const revisionRow = results[0]?.[0];
        const taskRow = results[1]?.[0] ?? locked[0];
        const drafts = results[4] ?? [];
        const entries = results[5] ?? [];
        const savedEntry = entries[0];
        if (!savedEntry) throw new Error("the inbox insert returned no row");
        if (!taskRow || !revisionRow) throw new Error("the alert rows were not saved");
        return { created: false, task: toTask(taskRow), revision: toRevision(revisionRow), draft: toDraft(drafts[0]), entry: { orgId: String(savedEntry.org_id), entryId: String(savedEntry.entry_id), taskId: String(savedEntry.task_id), revision: Number(savedEntry.revision), createdAt: String(savedEntry.created_at) } };
      }

      throw new Error("saveAlert needs either an open task or a revision");
    });
  }

  async markRevisionNotified(input: {
    orgId: string;
    taskId: string;
    revision: number;
    at: string;
  }): Promise<void> {
    await this.run(input.orgId, async (query) => {
      await query(
        `update task_revisions
            set notified_at = coalesce(notified_at, $4::timestamptz)
          where org_id = $1 and task_id = $2 and revision = $3`,
        [input.orgId, input.taskId, input.revision, input.at],
      );
    });
  }

  async markTaskRestarted(input: { orgId: string; taskId: string; at: string }): Promise<void> {
    await this.run(input.orgId, async (query) => {
      await query(
        `update tasks set restarts = restarts + 1, updated_at = $3::timestamptz
          where org_id = $1 and task_id = $2`,
        [input.orgId, input.taskId, input.at],
      );
    });
  }

  async markTaskStale(input: {
    orgId: string;
    taskId: string;
    at: string;
  }): Promise<{ staleRevisions: number; voidedDrafts: number }> {
    return this.run(input.orgId, async (query) => {
      const revisions = await query<Row>(
        `update task_revisions set stale_at = $3::timestamptz
          where org_id = $1 and task_id = $2 and stale_at is null
          returning revision`,
        [input.orgId, input.taskId, input.at],
      );
      const drafts = await query<Row>(
        `update drafts set status = 'discarded', updated_at = $3::timestamptz
          where org_id = $1 and task_id = $2 and status in ('pending', 'approved')
          returning draft_id`,
        [input.orgId, input.taskId, input.at],
      );
      return { staleRevisions: revisions.length, voidedDrafts: drafts.length };
    });
  }

  async loadTask(orgId: string, taskId: string): Promise<LoadedTask | null> {
    return this.run(orgId, async (query) => {
      const task = await query<Row>(
        `select ${TASK_COLUMNS} from tasks where org_id = $1 and task_id = $2`,
        [orgId, taskId],
      );
      if (!task[0]) return null;
      const revision = await query<Row>(
        `select ${REVISION_COLUMNS} from task_revisions
          where org_id = $1 and task_id = $2 order by revision desc limit 1`,
        [orgId, taskId],
      );
      const draft = revision[0]
        ? await query<Row>(
            `select ${DRAFT_COLUMNS} from drafts
              where org_id = $1 and task_id = $2 and revision = $3`,
            [orgId, taskId, Number(revision[0].revision)],
          )
        : [];
      return {
        task: toTask(task[0]),
        revision: revision[0] ? toRevision(revision[0]) : null,
        draft: draft[0] ? toDraft(draft[0]) : null,
      };
    });
  }

  async listTasks(orgId: string): Promise<AmbientTask[]> {
    return this.run(orgId, async (query) => {
      const rows = await query<Row>(
        `select ${TASK_COLUMNS} from tasks where org_id = $1 order by opened_at`,
        [orgId],
      );
      return rows.map((row) => toTask(row));
    });
  }

  async counts(orgId: string): Promise<{ tasks: number; revisions: number; drafts: number }> {
    return this.run(orgId, async (query) => {
      const rows = await query<Row>(
        `select
           (select count(*) from tasks where org_id = $1) as tasks,
           (select count(*) from task_revisions where org_id = $1) as revisions,
           (select count(*) from drafts where org_id = $1) as drafts`,
        [orgId],
      );
      const row = rows[0];
      return {
        tasks: Number(row?.tasks ?? 0),
        revisions: Number(row?.revisions ?? 0),
        drafts: Number(row?.drafts ?? 0),
      };
    });
  }
}
