/**
 * Renders trace.png for the step-4 killed-and-resumed run and writes the
 * raw points to traces/step04-resume.json.
 *
 *   node --experimental-strip-types scripts/make-resume-trace.ts
 *
 * No model is called: the run exercises the record (tasks, revisions,
 * drafts, the one alert) across four kill points, and the image shows what
 * the record held after each restart.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { MemoryRecordStore } from "../src/records/memory-store.ts";
import { notifyOnce, resumeTask } from "../src/records/resume.ts";
import { taskIdFor, type TaskOption } from "../src/records/types.ts";

const ORG = "org:sunrise-bakery";
const SOURCE = "mail/2027-03-03/0800-metro-flour-terms";
const TASK_ID = taskIdFor("bills-duty", SOURCE);

interface Point {
  at: string;
  label: string;
  tasks: number;
  revisions: number;
  drafts: number;
  alerts: number;
}

const points: Point[] = [];

function option(id: string): TaskOption {
  return { id, description: id, figures: {}, labels: [], sources: [] };
}

async function snapshot(store: MemoryRecordStore, at: string, label: string, alerts: number) {
  const counts = await store.counts(ORG);
  points.push({ at, label, ...counts, alerts });
}

async function main(): Promise<void> {
  const store = new MemoryRecordStore();
  let alerts = 0;

  await store.openTaskFromEvent({
    orgId: ORG,
    dutyId: "bills-duty",
    dutyVersion: 1,
    sourceEventId: SOURCE,
    taskId: TASK_ID,
    summary: "Metro Flour changed MF-2291's date",
    options: [option("pay-thursday"), option("ask-keep-friday")],
    rejected: [],
    reason: "the supplier changed the terms",
    at: "2027-03-03T08:00:00+05:00",
  });
  await snapshot(store, "08:00", "task opened, revision 1", alerts);

  if (await notifyOnce(store, ORG, TASK_ID, "08:00")) alerts++;
  await snapshot(store, "08:00", "alert 1 sent for revision 1", alerts);

  // Kill 1: before the 08:30 model work. Restart reads the record.
  await store.markTaskRestarted({ orgId: ORG, taskId: TASK_ID, at: "08:15" });
  const first = await resumeTask(store, ORG, TASK_ID);
  await snapshot(store, "08:15", `restart 1: notify=${first.shouldNotify}`, alerts);

  // Kill 2: after the new revision, before its draft.
  const revision = await store.appendRevision({
    orgId: ORG,
    taskId: TASK_ID,
    options: [option("ask-monday")],
    rejected: [{ id: "pay-thursday", description: "pay Thursday", reasons: ["below payroll"] }],
    reason: "the oven repair changed the balance",
    at: "2027-03-03T08:30:00+05:00",
  });
  await snapshot(store, "08:30", "revision 2 written", alerts);

  // Kill 3: after the draft, before the alert.
  await store.saveDraft({
    orgId: ORG,
    draftId: "draft-2",
    taskId: TASK_ID,
    revision: revision.revision,
    recipient: "Asif Raza, Metro Flour",
    body: "Could you accept payment on Monday 8 March?",
    status: "pending",
    createdAt: "2027-03-03T08:30:00+05:00",
    updatedAt: "2027-03-03T08:30:00+05:00",
  });
  await snapshot(store, "08:30", "draft saved for revision 2", alerts);

  // Kill 4: after the alert. A restart must not repeat it.
  if (await notifyOnce(store, ORG, TASK_ID, "08:30")) alerts++;
  await snapshot(store, "08:30", "alert 2 sent for revision 2", alerts);
  await store.markTaskRestarted({ orgId: ORG, taskId: TASK_ID, at: "08:31" });
  const last = await resumeTask(store, ORG, TASK_ID);
  await snapshot(store, "08:31", `restart 2: notify=${last.shouldNotify}`, alerts);
  if (await notifyOnce(store, ORG, TASK_ID, "08:31")) alerts++;
  await snapshot(store, "08:31", "after restart: no second alert", alerts);

  const final = await store.loadTask(ORG, TASK_ID);
  const report = {
    tenant: ORG,
    taskId: TASK_ID,
    points,
    final: {
      tasks: (await store.counts(ORG)).tasks,
      revisions: (await store.counts(ORG)).revisions,
      drafts: (await store.counts(ORG)).drafts,
      latestRevision: final?.revision?.revision,
      alerts,
      pendingOptions: final?.revision?.options.map((o) => o.id),
    },
  };

  mkdirSync(join(process.cwd(), "traces"), { recursive: true });
  writeFileSync(join("traces", "step04-resume.json"), JSON.stringify(report, null, 2));

  const rows = [
    ["tasks", (p: Point) => p.tasks],
    ["revisions", (p: Point) => p.revisions],
    ["drafts", (p: Point) => p.drafts],
    ["alerts", (p: Point) => p.alerts],
  ] as const;
  const width = 960;
  const left = 150;
  const top = 90;
  const gap = Math.floor((width - left - 40) / (points.length - 1));
  const rowGap = 70;
  const height = top + rows.length * rowGap + 50;

  const marks = rows
    .map(([name, read], row) =>
      points
        .map((point, index) => {
          const x = left + index * gap;
          const y = top + row * rowGap;
          return `<circle cx="${x}" cy="${y}" r="6" fill="#2563eb" />` +
            `<text x="${x}" y="${y - 12}" text-anchor="middle" font-size="12" fill="#111">${read(point)}</text>`;
        })
        .join("") +
      `<text x="20" y="${top + row * rowGap + 5}" font-size="14" fill="#111">${name}</text>`,
    )
    .join("");

  const ticks = points
    .map((point, index) => {
      const x = left + index * gap;
      return `<line x1="${x}" y1="${top - 20}" x2="${x}" y2="${top + rows.length * rowGap - 20}" stroke="#e5e7eb" />` +
        `<text x="${x}" y="${top - 30}" text-anchor="middle" font-size="11" fill="#374151">${point.at}</text>` +
        `<text x="${x}" y="${height - 20}" text-anchor="middle" font-size="10" fill="#6b7280">${point.label}</text>`;
    })
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="white" />
    <text x="20" y="30" font-size="18" font-weight="bold" fill="#111">Step 04 killed-and-resumed run (no model call)</text>
    ${ticks}${marks}
  </svg>`;

  await sharp(Buffer.from(svg)).png().toFile(join("trace.png"));
  console.log(JSON.stringify(report.final));
}

await main();
