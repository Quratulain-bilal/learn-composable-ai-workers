import { describe, expect, it } from "vitest";
import {
  INTERNAL_TENANT,
  WORKER_DEFINITIONS,
  contractFor,
} from "../../src/platform/definitions";
import {
  checkProcessStart,
  checkToolCall,
  ContractViolation,
} from "../../src/platform/contracts";
import { EscalationQueue } from "../../src/platform/escalation";
import { AssignmentRouter, MemoryPlatformUsage, WorkerRegistry } from "../../src/platform/workers";
import { registerAll } from "../../src/platform/definitions";

/**
 * Step 46: our own company's workers - the role contract and escalation are
 * checked in code, and the internal tenant never reaches a customer's data
 * beyond what its contract allows.
 */

describe("internal workers", () => {
  it("are registered as our own company's workers", () => {
    const internal = WORKER_DEFINITIONS.filter((w) => w.internal).map((w) => w.definition.id);
    expect(internal).toEqual(["support-triage", "renewal-tracking"]);
    expect(INTERNAL_TENANT.companyId).toBe("ledgerdesk-internal");
  });

  it("support-triage may search documents but never touch a shop's books", () => {
    const c = contractFor("support-triage");
    expect(() => checkToolCall(c, "search_documents", "public")).not.toThrow();
    // Outside its tools:
    expect(() => checkToolCall(c, "ask_books", "public")).toThrow(ContractViolation);
    // Outside its data classes - a customer's books, even with a tool it has:
    expect(() => checkToolCall(c, "search_documents", "customer-financial")).toThrow(
      /data class/i,
    );
  });

  it("renewal-tracking may read aggregates and escalate, but not post to the books", () => {
    const c = contractFor("renewal-tracking");
    expect(() => checkToolCall(c, "show_dashboard", "customer-financial")).not.toThrow();
    expect(() => checkToolCall(c, "request_approval", "customer-financial")).not.toThrow();
    expect(() => checkToolCall(c, "post_entries", "customer-financial")).toThrow(ContractViolation);
    expect(() => checkProcessStart(c, "monthly-close")).toThrow(ContractViolation);
  });

  it("assigns work to the internal tenant only, and never to a customer's", async () => {
    const registry = new WorkerRegistry();
    registerAll(registry);
    const usage = new MemoryPlatformUsage();
    const router = new AssignmentRouter(registry, usage);
    await router.assign(INTERNAL_TENANT.companyId, "support-triage", "answer a question");
    await router.assign(INTERNAL_TENANT.companyId, "renewal-tracking", "renewal check");
    expect(await usage.listForCompany(INTERNAL_TENANT.companyId)).toHaveLength(2);
    expect(await usage.listForCompany("co-customer")).toHaveLength(0);
    // Memory is per company and per worker: the internal worker's instance
    // is not a customer's.
    expect(router.memoryOf(INTERNAL_TENANT.companyId, "support-triage")).toHaveLength(1);
    expect(router.memoryOf("co-customer", "support-triage")).toHaveLength(0);
  });
});

describe("escalation", () => {
  it("reaches the named role within the stated time", () => {
    const queue = new EscalationQueue();
    const opened = queue.open({
      companyId: INTERNAL_TENANT.companyId,
      workerId: "renewal-tracking",
      reason: "a shop says it will leave",
      toRole: "owner",
      slaHours: 24,
      now: new Date("2026-12-10T09:00:00Z"),
    });
    expect(opened.deadlineAt).toBe("2026-12-11T09:00:00.000Z");
    expect(queue.openFor("owner")).toHaveLength(1);
    expect(queue.openFor("reviewer")).toHaveLength(0);

    const claimed = queue.claim(opened.id, {
      userId: "annashah",
      role: "owner",
      now: new Date("2026-12-10T12:00:00Z"),
    });
    expect(claimed.status).toBe("claimed");
    expect(claimed.claimedBy).toBe("annashah");
    expect(queue.overdue(new Date("2026-12-12T00:00:00Z"))).toHaveLength(0);
  });

  it("a wrong role cannot claim it, and an unclaimed one is overdue, never dropped", () => {
    const queue = new EscalationQueue();
    const opened = queue.open({
      companyId: INTERNAL_TENANT.companyId,
      workerId: "support-triage",
      reason: "possible cross-tenant leak",
      toRole: "owner",
      slaHours: 1,
      now: new Date("2026-12-10T09:00:00Z"),
    });
    expect(() =>
      queue.claim(opened.id, { userId: "someone", role: "reviewer" }),
    ).toThrow(/role/);
    const overdue = queue.overdue(new Date("2026-12-10T10:30:00Z"));
    expect(overdue.map((e) => e.id)).toEqual([opened.id]);
    expect(queue.openFor("owner")).toHaveLength(1);
  });
});
