import { describe, expect, it } from "vitest";
import { MemoryRecordStore } from "../../src/records/memory-store.ts";
import { MemoryActionKeyStore } from "../../src/triggers/action-keys.ts";
import {
  MemoryLeaseStore,
  processQueueMessage,
  QueueMessage,
  type IntakeDeps,
} from "../../src/triggers/intake.ts";

// Tenant isolation for the queue (step 6): Crescent Sweets' identical-looking
// email is a separate tenant, and a queue message whose tenant does not match
// its source can only ever act on the tenant it names - never the other one.

const AT = "2027-03-03T08:00:00+05:00";

function messageFor(orgId: string, patch?: Record<string, unknown>): QueueMessage {
  return QueueMessage.parse({
    orgId,
    dutyId: "watch-bills",
    dutyVersion: 1,
    source: "mail",
    deliveredAt: AT,
    mail: {
      messageId: "<shared-looking@metroflour.example.com>",
      subject: "Invoice MF-2291",
      invoices: [{ supplier: "Metro Flour", invoiceNumber: "MF-2291" }],
    },
    ...patch,
  });
}

interface Harness {
  deps: IntakeDeps;
  notifications: string[];
}

function harness(): Harness {
  const notifications: string[] = [];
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
      })),
    notify: ({ orgId }) => {
      notifications.push(orgId);
    },
  };
  return { deps, notifications };
}

describe("cross-tenant queue messages", () => {
  it("Crescent Sweets' identical-looking email opens its own task, not Sunrise's", async () => {
    const { deps, notifications } = harness();

    const sunrise = await processQueueMessage(deps, messageFor("org:sunrise-bakery"), AT);
    const crescent = await processQueueMessage(deps, messageFor("org:crescent-sweets"), AT);

    // Same Message-ID and invoice, different tenant: each opens its own task.
    expect(sunrise.tasksOpened).toBe(1);
    expect(crescent.tasksOpened).toBe(1);
    expect(crescent.tasksRevised).toBe(0);
    // Two notifications, one per tenant - neither replaces the other.
    expect(notifications).toEqual(["org:sunrise-bakery", "org:crescent-sweets"]);
  });

  it("a message whose tenant does not match its source acts only on the tenant it names", async () => {
    const { deps } = harness();

    // The email already arrived for Sunrise...
    const sunrise = await processQueueMessage(deps, messageFor("org:sunrise-bakery"), AT);

    // ...then the same source event is delivered claiming Crescent as tenant.
    const mismatched = await processQueueMessage(deps, messageFor("org:crescent-sweets"), AT);

    // It cannot reach Sunrise's task: Crescent gets its own task instead of a
    // revision of Sunrise's, and Sunrise's work stays as it was.
    expect(mismatched.tasksOpened).toBe(1);
    expect(mismatched.tasksRevised).toBe(0);

    // Sunrise's redelivery is still just a duplicate of Sunrise's own event.
    const redelivered = await processQueueMessage(deps, messageFor("org:sunrise-bakery"), AT);
    expect(redelivered.status).toBe("duplicate");
    expect(sunrise.tasksOpened).toBe(1);
  });
});
