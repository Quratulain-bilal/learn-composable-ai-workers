/**
 * Renders trace.png for the step-5 duty lifecycle and writes the raw points
 * to traces/step05-duties.json.
 *
 *   node --experimental-transform-types scripts/make-duty-trace.ts
 *
 * One duty goes from draft to active, is narrowed, opens a task that records
 * its version, is paused (no task), and is cancelled. No model is called.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { MemoryDutyStore } from "../src/duties/store.ts";
import {
  activateDuty,
  cancelDuty,
  changeDuty,
  pauseDuty,
  taskForEvent,
} from "../src/duties/operations.ts";
import { DutyActor, DutyProposal, DutyRecord } from "../src/duties/types.ts";

const ORG = "org:sunrise-bakery";
const actor = DutyActor.parse({ orgId: ORG, userId: "user-nadia", role: "owner", verified: true });
const store = new MemoryDutyStore();

interface Point {
  at: string;
  label: string;
  version: number;
  status: string;
  suppliers: number;
  tasksOpened: number;
}

const points: Point[] = [];
let tasksOpened = 0;

function snap(duty: { version: number; status: string; scope: { suppliers: string[] } }, at: string, label: string) {
  points.push({
    at,
    label,
    version: duty.version,
    status: duty.status,
    suppliers: duty.scope.suppliers.length,
    tasksOpened,
  });
}

async function main(): Promise<void> {
  let duty = DutyRecord.parse({
    orgId: ORG,
    dutyId: "watch-bills",
    name: "Watch my bills",
    version: 1,
    status: "draft",
    ownerId: "user-nadia",
    scope: { sources: ["mail/sunrise"], suppliers: ["Metro Flour", "Gulf Pack"], actions: ["read", "draft"] },
    schedule: ["0 8 * * *"],
    events: ["supplier-email"],
    deadline: "2027-03-05",
    envelope: {
      approvals: ["payment.run", "message.send"],
      autoApproveBelowMinor: 0,
      quietHours: { start: "22:00", end: "07:00" },
      stopConditions: ["owner.cancel"],
      targetLevel: 1,
    },
    evidence: [],
    unresolved: [],
    createdAt: "2027-03-03T07:00:00+05:00",
    updatedAt: "2027-03-03T07:00:00+05:00",
  });
  await store.put(duty);
  snap(duty, "07:00", "draft, version 1");

  duty = (await activateDuty({ duty, actor, store, at: "2027-03-03T07:05:00+05:00" })).duty!;
  snap(duty, "07:05", "owner activates");

  duty = (
    await changeDuty({
      current: duty,
      proposal: DutyProposal.parse({ changes: [{ field: "scope.suppliers", value: ["Metro Flour"] }] }),
      actor,
      store,
      at: "2027-03-03T07:10:00+05:00",
    })
  ).duty!;
  snap(duty, "07:10", "narrowed to Metro Flour");

  const task = taskForEvent({ duty, eventId: "mail/0800", at: "2027-03-03T08:00:00+05:00" });
  if (task.created) tasksOpened += 1;
  snap(duty, "08:00", `task keeps version ${task.task?.dutyVersion}`);

  duty = (await pauseDuty({ duty, actor, store, at: "2027-03-03T08:10:00+05:00" })).duty!;
  snap(duty, "08:10", "owner pauses");

  const afterPause = taskForEvent({ duty, eventId: "mail/0830", at: "2027-03-03T08:30:00+05:00" });
  snap(duty, "08:30", afterPause.created ? "task opened" : "no task while paused");

  duty = (await cancelDuty({ duty, actor, store, at: "2027-03-03T09:00:00+05:00" })).duty!;
  snap(duty, "09:00", "owner cancels");

  const history = await store.history(ORG, "watch-bills");
  const report = { tenant: ORG, points, final: { version: duty.version, status: duty.status, history: history.length, tasksOpened } };
  mkdirSync(join(process.cwd(), "traces"), { recursive: true });
  writeFileSync(join("traces", "step05-duties.json"), JSON.stringify(report, null, 2));

  const rows = [
    ["version", (p: Point) => p.version],
    ["suppliers", (p: Point) => p.suppliers],
    ["tasks opened", (p: Point) => p.tasksOpened],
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
    <text x="20" y="30" font-size="18" font-weight="bold" fill="#111">Step 05 duty lifecycle (no model call)</text>
    ${ticks}${marks}
  </svg>`;
  await sharp(Buffer.from(svg)).png().toFile(join("trace.png"));
  console.log(JSON.stringify(report.final));
}

await main();
