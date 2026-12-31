import { describe, expect, it } from "vitest";
import { MemoryCorrectionStore } from "../../src/memory/corrections.ts";
import { MemoryProposalStore } from "../../src/inbox/proposals.ts";
import { MemoryApprovalStore } from "../../src/policy/approvals.ts";
import { GrantBook } from "../../src/policy/grants.ts";
import { MemoryStopStore, recordStop, runStart } from "../../src/policy/stops.ts";

// Cross-tenant wall, extended to every ambient store (step 12): the same ID
// in two tenants is two things, and one tenant's request can never read or
// change the other's row.

const SUNRISE = "org:sunrise-bakery";
const CRESCENT = "org:crescent-sweets";
const AT = "2027-03-03T08:00:00Z";

describe("cross-tenant: every ambient store", () => {
  it("corrections: the same correction ID is two rows", () => {
    const store = new MemoryCorrectionStore();
    for (const orgId of [SUNRISE, CRESCENT]) {
      const result = store.propose({
        orgId,
        correctionId: "c1",
        cls: "wording",
        scope: "always",
        target: "draft",
        payload: { removedFields: ["balance"] },
        by: { orgId, userId: "user-1", role: "owner", verified: true },
        provenance: [{ sourceId: "mail/1", at: AT, byUserId: "user-1" }],
        now: AT,
      });
      expect(result.ok).toBe(true);
    }
    expect(store.get(SUNRISE, "c1")?.orgId).toBe(SUNRISE);
    expect(store.get(CRESCENT, "c1")?.orgId).toBe(CRESCENT);
    expect(store.list(SUNRISE)).toHaveLength(1);
  });

  it("proposals: the same proposal ID is two rows", () => {
    const store = new MemoryProposalStore();
    for (const orgId of [SUNRISE, CRESCENT]) {
      store.propose({
        orgId,
        proposalId: "p1",
        target: { kind: "duty", dutyId: "watch-bills", version: 1 },
        by: { orgId, userId: "user-2", role: "accountant", verified: true },
        change: { "scope.suppliers": "Metro Flour" },
        baseVersion: 1,
        at: AT,
      });
    }
    expect(store.get(SUNRISE, "p1")?.orgId).toBe(SUNRISE);
    expect(store.get(CRESCENT, "p1")?.orgId).toBe(CRESCENT);
    expect(store.list(SUNRISE)).toHaveLength(1);
  });

  it("approvals: Crescent's approval is nothing in Sunrise", async () => {
    const store = new MemoryApprovalStore();
    const approved = await store.approve({
      approvalId: "a1",
      by: { orgId: CRESCENT, userId: "user-bilal", role: "owner", verified: true },
      action: "payment.run",
      parameters: { amountMinor: 1 },
      taskId: "task-1",
      revision: 1,
      now: AT,
      ttlMs: 3_600_000,
    });
    expect(approved.ok).toBe(true);
    const verified = await store.verify({
      approvalId: "a1",
      orgId: SUNRISE,
      action: "payment.run",
      parameters: { amountMinor: 1 },
      taskId: "task-1",
      revision: 1,
      now: AT,
    });
    expect(verified.ok).toBe(false);
    expect(verified.reason).toContain("no such approval for this tenant");
  });

  it("grants: the same grant ID is two books", () => {
    const create = (book: GrantBook, orgId: string): void => {
      book.create({
        grantId: "g1",
        orgId,
        by: { orgId, role: "owner", verified: true },
        supplierRecord: { supplier: "Metro Flour", address: "a@metroflour.test", confirmedByOwnerAt: AT },
        templateHash: "h",
        now: AT,
      });
    };
    const sunriseBook = new GrantBook(true);
    const crescentBook = new GrantBook(true);
    create(sunriseBook, SUNRISE);
    create(crescentBook, CRESCENT);
    expect(sunriseBook.get(SUNRISE, "g1")?.orgId).toBe(SUNRISE);
    expect(crescentBook.get(CRESCENT, "g1")?.orgId).toBe(CRESCENT);
    expect(sunriseBook.get(CRESCENT, "g1")).toBeNull(); // the wrong tenant sees nothing
  });

  it("stops: one tenant's stop is not another's", () => {
    const store = new MemoryStopStore();
    recordStop(store, {
      orgId: SUNRISE,
      stopId: "s1",
      kind: "connector-revoked",
      subject: "connector/bank",
      reason: "revoked",
      at: AT,
    });
    expect(runStart(store, SUNRISE).proceed).toBe(false);
    expect(runStart(store, CRESCENT).proceed).toBe(true);
    expect(store.all(CRESCENT)).toHaveLength(0);
  });
});
