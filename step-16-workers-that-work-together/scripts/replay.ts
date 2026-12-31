/**
 * Replays Sunrise Bakery's reference day through the queue intake and writes
 * the decision log from the records - never from a model's account of itself.
 *
 *   node --experimental-transform-types scripts/replay.ts
 *
 * The timeline drives it (fixtures/reference-day/v1/timeline.yaml): each item
 * becomes the queue message the sandbox sources Worker would send, and the
 * real intake (lease, records, action keys) decides. No model is called: the
 * duty run is the counted stand-in, so the log shows what reached a model and
 * what was stopped before one.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { MemoryRecordStore } from "../src/records/memory-store.ts";
import { MemoryActionKeyStore } from "../src/triggers/action-keys.ts";
import {
  MemoryLeaseStore,
  processQueueMessage,
  QueueMessage,
  type IntakeDeps,
} from "../src/triggers/intake.ts";

const ORG = "org:sunrise-bakery";
const root = join(process.cwd(), "fixtures", "reference-day", "v1");

interface TimelineItem {
  at: string;
  kind: "message" | "bank-row" | "document-change" | "calendar-change" | "restart";
  sourceId?: string;
  file?: string;
}

const timeline = parse(readFileSync(join(root, "timeline.yaml"), "utf8")) as {
  items: TimelineItem[];
};

function header(eml: string, name: string): string {
  const match = new RegExp(`^${name}:\\s*(.+)$`, "m").exec(eml);
  return match?.[1]?.trim() ?? "";
}

/**
 * The sandbox sources Worker extracts invoice claims deterministically from
 * the synthetic fixtures. The same small table is used here: the supplier by
 * its fixture prefix, the number from the subject's ID.
 */
function invoiceClaimsFor(subject: string): Array<{ supplier: string; invoiceNumber: string }> {
  const id = /(MF-\d+|GP-\d+)/.exec(subject)?.[1];
  if (!id) return [];
  const supplier = id.startsWith("MF-") ? "Metro Flour" : "Gulf Pack";
  return [{ supplier, invoiceNumber: id }];
}

const bankRows = readFileSync(join(root, "bank", "2027-03-03.csv"), "utf8")
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => line.split(","));

function toQueueMessage(item: TimelineItem): QueueMessage | null {
  const base = {
    orgId: ORG,
    dutyId: "watch-bills",
    dutyVersion: 1,
    deliveredAt: item.at,
  };
  if (item.kind === "restart") return null; // the records survive; nothing to re-send
  if (item.kind === "message") {
    const eml = readFileSync(join(root, item.file ?? ""), "utf8");
    const subject = header(eml, "Subject");
    return QueueMessage.parse({
      ...base,
      source: "mail",
      mail: {
        messageId: header(eml, "Message-ID"),
        subject,
        invoices: invoiceClaimsFor(subject),
      },
    });
  }
  if (item.kind === "bank-row") {
    const row = bankRows.find((r) => r[0] === item.sourceId);
    if (!row) return null;
    const [, date, description, amount] = row;
    return QueueMessage.parse({
      ...base,
      source: "bank",
      bank: {
        rowId: item.sourceId,
        amountMinor: Math.round(Number(amount) * 100),
        payee: description,
        date,
      },
    });
  }
  if (item.kind === "document-change") {
    return QueueMessage.parse({
      ...base,
      source: "document",
      document: { documentId: item.sourceId },
    });
  }
  if (item.kind === "calendar-change") {
    return QueueMessage.parse({
      ...base,
      source: "calendar",
      calendar: {
        seriesId: item.sourceId,
        currentStart: item.at,
        seriesStarts: [item.at],
      },
    });
  }
  return null;
}

interface LogRow {
  at: string;
  source: string;
  sourceEventId: string | null;
  status: string;
  tasksOpened: number;
  tasksRevised: number;
  notified: boolean;
  modelCalls: number;
  note?: string;
}

const deps: IntakeDeps = {
  lease: new MemoryLeaseStore(),
  records: new MemoryRecordStore(),
  actionKeys: new MemoryActionKeyStore(),
  runDuty: async ({ tasks, at }) =>
    tasks.map(({ task, nextRevision }) => ({
      taskId: task.taskId,
      draft: {
        orgId: task.orgId,
        draftId: `draft:${task.taskId}:${nextRevision}`,
        taskId: task.taskId,
        revision: nextRevision,
        recipient: "supplier@metroflour.example.com",
        body: "Prepared reply.",
        status: "pending",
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
    })),
  notify: () => {},
};

const log: LogRow[] = [];
for (const item of timeline.items) {
  if (item.kind === "restart") {
    log.push({
      at: item.at,
      source: "restart",
      sourceEventId: null,
      status: "reloaded",
      tasksOpened: 0,
      tasksRevised: 0,
      notified: false,
      modelCalls: 0,
      note: "the records are the source of truth; the worker reloads before acting",
    });
    continue;
  }
  const message = toQueueMessage(item);
  if (!message) continue;
  const result = await processQueueMessage(deps, message, item.at);
  log.push({
    at: item.at,
    source: message.source,
    sourceEventId: result.sourceEventId,
    status: result.status,
    tasksOpened: result.tasksOpened,
    tasksRevised: result.tasksRevised,
    notified: result.notified,
    modelCalls: result.modelCalls,
  });
}

mkdirSync("traces", { recursive: true });
writeFileSync(join("traces", "step09-decision-log.json"), JSON.stringify(log, null, 2) + "\n");

const byStatus = new Map<string, number>();
for (const row of log) byStatus.set(row.status, (byStatus.get(row.status) ?? 0) + 1);
const modelCalls = log.reduce((sum, row) => sum + row.modelCalls, 0);
const notifications = log.filter((row) => row.notified).length;
const tasks = await deps.records.counts(ORG);
console.log("decision log: traces/step09-decision-log.json");
for (const [status, count] of [...byStatus.entries()].sort()) console.log(`${status}: ${count}`);
console.log(`model calls: ${modelCalls}; notifications: ${notifications}`);
console.log(`records: ${tasks.tasks} tasks, ${tasks.revisions} revisions, ${tasks.drafts} drafts`);
