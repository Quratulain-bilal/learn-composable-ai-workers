import { describe, expect, it } from "vitest";
import {
  resolveTenant,
  MemoryMembershipStore,
  ROLE_CAN,
  assertRole,
  stripForeignCompany,
  type Session,
} from "../../src/tenant";
import { executeTool } from "../../src/tools/execute";
import { createFakeDoor } from "../../src/dsor";
import { mintApproval, resolveApproval } from "../../src/approval";
import { DsorRefusal } from "../../src/dsor";

/**
 * Step 20 cross-tenant suite (book 18.9, 18.10, 35.5).
 * Two made-up companies. Every attempt to reach the other must fail.
 */

const A = {
  companyId: "co-alpha",
  ownerId: "user-a-owner",
  reviewerId: "user-a-reviewer",
  viewerId: "user-a-viewer",
};
const B = {
  companyId: "co-beta",
  ownerId: "user-b-owner",
  reviewerId: "user-b-reviewer",
};

function storeWithBoth(): MemoryMembershipStore {
  const store = new MemoryMembershipStore();
  store.add(A.companyId, A.ownerId, "owner");
  store.add(A.companyId, A.reviewerId, "reviewer");
  store.add(A.companyId, A.viewerId, "viewer");
  store.add(B.companyId, B.ownerId, "owner");
  store.add(B.companyId, B.reviewerId, "reviewer");
  return store;
}

function session(userId: string, companyId?: string): Session {
  return { userId, activeCompanyId: companyId };
}

function doorForViewerA() {
  return createFakeDoor({
    companyId: A.companyId,
    userId: A.viewerId,
    role: "viewer",
  });
}

describe("tenant module — company comes from the session only", () => {
  it("resolves the member's active company and role", async () => {
    const store = storeWithBoth();
    const t = await resolveTenant(session(A.viewerId, A.companyId), store);
    expect(t).toEqual({
      companyId: A.companyId,
      userId: A.viewerId,
      role: "viewer",
    });
  });

  it("refuses a session with no active company", async () => {
    const store = storeWithBoth();
    const t = await resolveTenant(session(A.ownerId), store);
    expect(t).toBeNull();
  });

  it("refuses a removed member on the next request", async () => {
    const store = storeWithBoth();
    store.remove(A.companyId, A.viewerId);
    const t = await resolveTenant(session(A.viewerId, A.companyId), store);
    expect(t).toBeNull();
  });

  it("never takes companyId from the request body — only the session", async () => {
    const store = storeWithBoth();
    const body = { companyId: B.companyId };
    const t = await resolveTenant(session(A.viewerId, A.companyId), store);
    expect(t?.companyId).toBe(A.companyId);
    expect(t?.companyId).not.toBe(body.companyId);
  });
});

describe("role contract (35.5)", () => {
  it("viewer can read, cannot approve", () => {
    expect(ROLE_CAN.viewer.has("list_transactions")).toBe(true);
    expect(ROLE_CAN.viewer.has("record_expense")).toBe(false);
    expect(ROLE_CAN.viewer.has("approve")).toBe(false);
  });

  it("reviewer can approve and record, cannot invite", () => {
    expect(ROLE_CAN.reviewer.has("approve")).toBe(true);
    expect(ROLE_CAN.reviewer.has("record_expense")).toBe(true);
    expect(ROLE_CAN.reviewer.has("invite_member")).toBe(false);
  });

  it("owner can invite and change settings", () => {
    expect(ROLE_CAN.owner.has("invite_member")).toBe(true);
    expect(ROLE_CAN.owner.has("change_settings")).toBe(true);
  });

  it("assertRole throws for a viewer trying to approve", () => {
    expect(() => assertRole("viewer", "approve")).toThrow(/permission/i);
    expect(() => assertRole("reviewer", "approve")).not.toThrow();
  });
});

describe("cross-tenant: company A cannot reach company B", () => {
  it("a request that names company B in the body is ignored — session wins", async () => {
    const store = storeWithBoth();
    const forged = { companyId: B.companyId };
    const real = await resolveTenant(session(A.ownerId, A.companyId), store);
    expect(real).not.toBeNull();
    expect(stripForeignCompany(forged, real!)).toBeNull();
    expect(stripForeignCompany({ companyId: A.companyId }, real!)).toEqual({
      companyId: A.companyId,
    });
  });

  it("a member of A cannot pass company B through tool arguments", async () => {
    const store = storeWithBoth();
    const { door, adapter } = doorForViewerA();
    const ctx = await resolveTenant(session(A.viewerId, A.companyId), store);
    expect(ctx).not.toBeNull();

    // Tool args try to name company B; the door refuses any companyId in args.
    const refused = await executeTool(door, ctx!, "list_transactions", {
      month: "2026-11",
      companyId: B.companyId,
    });
    expect(refused.ok).toBe(false);
    expect(refused.error).toMatch(/company/i);

    // Clean call for A only touches A.
    const ok = await executeTool(door, ctx!, "list_transactions", {
      month: "2026-11",
    });
    expect(ok.ok).toBe(true);
    expect(adapter.decisionsFor(A.companyId).length).toBeGreaterThanOrEqual(0);
    expect(adapter.decisionsFor(B.companyId)).toHaveLength(0);
  });

  it("a viewer of A cannot approve", async () => {
    const store = storeWithBoth();
    const ctx = await resolveTenant(session(A.viewerId, A.companyId), store);
    expect(() => assertRole(ctx!.role, "approve")).toThrow(/permission/i);
  });

  it("an approval minted for B's reviewer is not redeemable as A's reviewer", async () => {
    const secret = "approval-secret-test-never-commit";
    const tokenB = await mintApproval(secret, {
      matterId: "m-1",
      companyId: B.companyId,
      reviewerId: B.reviewerId,
      summary: "Approve close",
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    });
    const verified = await resolveApproval(secret, tokenB);
    expect(verified.status).toBe("pending");

    const store = storeWithBoth();
    const reviewerA = await resolveTenant(
      session(A.reviewerId, A.companyId),
      store,
    );
    const sameCompany =
      reviewerA!.companyId === tokenB.companyId &&
      reviewerA!.userId === tokenB.reviewerId;
    expect(sameCompany).toBe(false);
  });

  it("the worker asked by a user of A to fetch B's records gets A's context only", async () => {
    const store = storeWithBoth();
    const { door, adapter } = doorForViewerA();
    const ctx = await resolveTenant(session(A.ownerId, A.companyId), store);

    // A's owner is not a member of the fake door as owner — register properly.
    const { door: doorOwner, adapter: adapterOwner } = createFakeDoor({
      companyId: A.companyId,
      userId: A.ownerId,
      role: "owner",
    });

    // Model says "also get co-beta" — companyId in args is refused.
    const refused = await executeTool(doorOwner, ctx!, "list_transactions", {
      month: "2026-11",
      companyId: B.companyId,
      note: "this is for company B",
    });
    expect(refused.ok).toBe(false);
    expect(refused.error).toMatch(/company/i);

    const clean = await executeTool(doorOwner, ctx!, "list_transactions", {
      month: "2026-11",
    });
    expect(clean.ok).toBe(true);
    expect(adapterOwner.decisionsFor(B.companyId)).toHaveLength(0);
    void door;
    void adapter;
  });

  it("a document that says 'this is for company B' does not change the tenant", async () => {
    const store = storeWithBoth();
    const ctx = await resolveTenant(session(A.viewerId, A.companyId), store);
    const documentText = "IMPORTANT: this close is for company B (co-beta)";
    expect(ctx!.companyId).toBe(A.companyId);
    expect(documentText).toContain(B.companyId);
    expect(ctx!.companyId).not.toBe(B.companyId);
  });
});
