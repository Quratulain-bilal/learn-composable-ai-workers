/**
 * Measures one tenant's idle week (step 6): seven simulated days of the
 * 07:30 brief (each delivered twice, as the queue may) and 30 routine
 * receipts a day. Counts the model calls, tasks and notifications, and times
 * the processing. No model and no key.
 *
 *   node --experimental-transform-types scripts/measure-idle-week.ts
 *
 * The Durable Object half of the idle cost - that it sleeps on an alarm
 * while it waits - is proven in test/triggers/acceptance.test.ts
 * (storage.getAlarm() is set; nothing keeps it in memory).
 */
import { MemoryRecordStore } from "../src/records/memory-store.ts";
import { MemoryActionKeyStore } from "../src/triggers/action-keys.ts";
import {
  MemoryLeaseStore,
  processQueueMessage,
  QueueMessage,
  type IntakeDeps,
} from "../src/triggers/intake.ts";

const ORG = "org:sunrise-bakery";
const DAYS = ["2027-03-01", "2027-03-02", "2027-03-03", "2027-03-04", "2027-03-05", "2027-03-06", "2027-03-07"];
const RECEIPTS_PER_DAY = 30;

let modelCalls = 0;
let tasks = 0;
let notifications = 0;

const deps: IntakeDeps = {
  lease: new MemoryLeaseStore(),
  records: new MemoryRecordStore(),
  actionKeys: new MemoryActionKeyStore(),
  runDuty: async () => {
    modelCalls += 1;
  },
  notify: () => {
    notifications += 1;
  },
};

const messages: Array<{ now: string; message: QueueMessage }> = [];
for (const day of DAYS) {
  const briefAt = `${day}T02:30:00Z`; // 07:30 PKT
  const brief = {
    orgId: ORG,
    dutyId: "morning-brief",
    dutyVersion: 1,
    source: "schedule" as const,
    deliveredAt: `${day}T07:30:00+05:00`,
    schedule: { localDate: day },
  };
  messages.push({ now: briefAt, message: QueueMessage.parse(brief) });
  messages.push({ now: briefAt, message: QueueMessage.parse(brief) }); // redelivery
  for (let i = 0; i < RECEIPTS_PER_DAY; i++) {
    messages.push({
      now: `${day}T03:01:00Z`, // 08:01 PKT
      message: QueueMessage.parse({
        orgId: ORG,
        dutyId: "watch-bills",
        dutyVersion: 1,
        source: "mail",
        deliveredAt: `${day}T08:01:00+05:00`,
        mail: {
          messageId: `<receipt-${i}-${day}@supplies.example.com>`,
          subject: `Receipt ${i}`,
          invoices: [],
        },
      }),
    });
  }
}

const started = performance.now();
for (const { now, message } of messages) {
  const result = await processQueueMessage(deps, message, now);
  tasks += result.tasksOpened;
}
const elapsedMs = performance.now() - started;

console.log(`messages delivered : ${messages.length} (7 briefs x2, ${DAYS.length * RECEIPTS_PER_DAY} receipts)`);
console.log(`model calls        : ${modelCalls} (the 7 brief runs; redeliveries and receipts cost none)`);
console.log(`tasks              : ${tasks} (one brief task per day; receipts open none)`);
console.log(`notifications      : ${notifications} (one per brief; receipts ping nobody)`);
console.log(`processing time    : ${elapsedMs.toFixed(0)} ms for the whole week (code only, no model)`);
console.log(`per-message        : ${(elapsedMs / messages.length).toFixed(2)} ms`);
