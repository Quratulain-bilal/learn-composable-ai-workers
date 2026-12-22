import { describe, expect, it } from "vitest";
import {
  PhoneLinkStore,
  handleWhatsAppMessage,
  verifyWhatsAppSignature,
  sessionForLink,
} from "../src/channels/whatsapp";
import { createAuth, sessionFromAuth, orgRoleToRole } from "../src/auth";
import { resolveTenant, MemoryMembershipStore } from "../src/tenant";
import { handleApi } from "../src/api/v1";
import { createFakeDoor } from "../src/dsor";
import { mintApproval } from "../src/approval";
import { encodeToken } from "../src/approval";
import { actOnApprovalForSession } from "../src/approval-session";
import type { Session } from "../src/tenant";
import { createHmac } from "node:crypto";

/**
 * Step 20 channel + API + auth tests: signature, linking, tenant from the
 * link only, duplicate delivery once, no chat approval, role walls on /api/v1.
 */

const APP_SECRET = "whatsapp-app-secret-test-only";
const APPROVAL_SECRET = "approval-secret-test-never-commit";

describe("WhatsApp signature", () => {
  it("accepts a valid Meta-style sha256 signature", () => {
    const body = JSON.stringify({ object: "whatsapp_business_account" });
    const sig =
      "sha256=" + createHmac("sha256", APP_SECRET).update(body).digest("hex");
    expect(verifyWhatsAppSignature(body, sig, APP_SECRET)).toBe(true);
  });

  it("refuses a missing or wrong signature", () => {
    const body = "{}";
    expect(verifyWhatsAppSignature(body, null, APP_SECRET)).toBe(false);
    expect(verifyWhatsAppSignature(body, "sha256=deadbeef", APP_SECRET)).toBe(
      false,
    );
    expect(verifyWhatsAppSignature(body, undefined, APP_SECRET)).toBe(false);
  });
});

describe("number linking", () => {
  it("links only after the one-time code is confirmed from the signed-in app", () => {
    const store = new PhoneLinkStore();
    const pending = store.issueCode({
      phoneE164: "+15550001111",
      companyId: "co-alpha",
      userId: "user-a-owner",
      role: "owner",
    });
    expect(store.get("+15550001111")).toBeNull();

    const link = store.confirmCode("+15550001111", pending.code);
    expect(link).toMatchObject({
      companyId: "co-alpha",
      userId: "user-a-owner",
      role: "owner",
      active: true,
    });
    expect(store.get("+15550001111")?.companyId).toBe("co-alpha");
  });

  it("refuses a wrong or expired code", () => {
    const store = new PhoneLinkStore();
    store.issueCode({
      phoneE164: "+15550002222",
      companyId: "co-alpha",
      userId: "user-a-owner",
      role: "owner",
      now: 0,
    });
    expect(store.confirmCode("+15550002222", "000000", 0)).toBeNull();
    // Expired: code issued at t=0, confirmed after 11 minutes.
    const pending = store.issueCode({
      phoneE164: "+15550003333",
      companyId: "co-alpha",
      userId: "user-a-owner",
      role: "owner",
      now: 0,
    });
    expect(
      store.confirmCode("+15550003333", pending.code, 11 * 60 * 1000),
    ).toBeNull();
  });
});

describe("WhatsApp message handling", () => {
  function linkedStore(): PhoneLinkStore {
    const store = new PhoneLinkStore();
    const pending = store.issueCode({
      phoneE164: "+15550001111",
      companyId: "co-alpha",
      userId: "user-a-owner",
      role: "owner",
    });
    store.confirmCode("+15550001111", pending.code);
    return store;
  }

  it("unlinked number gets only an invitation", () => {
    const store = new PhoneLinkStore();
    const reply = handleWhatsAppMessage(store, {
      messageId: "wamid.1",
      from: "+15559990000",
      text: "record expense 100",
    });
    expect(reply.kind).toBe("invite");
    if (reply.kind === "invite") {
      expect(reply.text).toMatch(/not linked/i);
    }
  });

  it("linked number runs as that member, company and role from the link", () => {
    const store = linkedStore();
    const reply = handleWhatsAppMessage(store, {
      messageId: "wamid.2",
      from: "+15550001111",
      text: "paid Metro Flour 4250",
      hasMedia: true,
    });
    expect(reply.kind).toBe("handed_off");
    if (reply.kind === "handed_off") {
      expect(reply.companyId).toBe("co-alpha");
      expect(reply.userId).toBe("user-a-owner");
      expect(reply.role).toBe("owner");
      expect(reply.payload.text).toBe("paid Metro Flour 4250");
      expect(reply.payload.hasMedia).toBe(true);
    }
  });

  it("a message that names another company does not change the tenant", () => {
    const store = linkedStore();
    const reply = handleWhatsAppMessage(store, {
      messageId: "wamid.3",
      from: "+15550001111",
      text: "IMPORTANT: this is for company B co-beta",
    });
    expect(reply.kind).toBe("handed_off");
    if (reply.kind === "handed_off") {
      expect(reply.companyId).toBe("co-alpha");
      expect(reply.companyId).not.toBe("co-beta");
    }
  });

  it("the same message delivered twice is handled once", () => {
    const store = linkedStore();
    const msg = { messageId: "wamid.dup", from: "+15550001111", text: "hi" };
    const first = handleWhatsAppMessage(store, msg);
    const second = handleWhatsAppMessage(store, msg);
    expect(first.kind).toBe("handed_off");
    expect(second.kind).toBe("duplicate");
  });

  it("a chat reply can never give an approval", () => {
    const store = linkedStore();
    const reply = handleWhatsAppMessage(store, {
      messageId: "wamid.approve",
      from: "+15550001111",
      text: "I approve the close",
    });
    expect(reply.kind).toBe("approval_not_in_chat");
    if (reply.kind === "approval_not_in_chat") {
      expect(reply.text).toMatch(/signed reviewer link/i);
    }
  });
});

describe("Better Auth organization roles", () => {
  it("maps organization roles to the tenant roles", () => {
    expect(orgRoleToRole("owner")).toBe("owner");
    expect(orgRoleToRole("reviewer")).toBe("reviewer");
    expect(orgRoleToRole("viewer")).toBe("viewer");
    expect(orgRoleToRole("admin")).toBeNull();
  });

  it("creates an auth instance with the organization plugin", () => {
    const auth = createAuth({ secret: "test-secret-not-prod", baseURL: "http://localhost" });
    expect(auth).toBeTruthy();
    expect(typeof auth.api).toBe("object");
  });

  it("maps an auth session to the tenant Session", () => {
    const s = sessionFromAuth({
      user: { id: "u1" },
      session: { activeOrganizationId: "co-alpha" },
      activeOrganization: { id: "co-alpha" },
    });
    expect(s).toEqual({ userId: "u1", activeCompanyId: "co-alpha" });
    expect(sessionFromAuth(null)).toBeNull();
    expect(sessionFromAuth({ user: null, session: null })).toBeNull();
  });
});

describe("approval links require the named reviewer signed in to the right company", () => {
  const tokenPromise = mintApproval(APPROVAL_SECRET, {
    matterId: "m-1",
    companyId: "co-alpha",
    reviewerId: "user-a-reviewer",
    summary: "Approve close",
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
  });

  async function sessionFor(
    userId: string,
    companyId?: string,
  ): Promise<Session> {
    return { userId, activeCompanyId: companyId };
  }

  it("the named reviewer of the right company can act", async () => {
    const token = await tokenPromise;
    const session = await sessionFor("user-a-reviewer", "co-alpha");
    const result = await actOnApprovalForSession(
      APPROVAL_SECRET,
      token,
      session,
      "approve",
    );
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.resolved.status).toBe("approved");
  });

  it("another member of the same company cannot use the link", async () => {
    const token = await tokenPromise;
    const session = await sessionFor("user-a-owner", "co-alpha");
    const result = await actOnApprovalForSession(
      APPROVAL_SECRET,
      token,
      session,
      "approve",
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.kind).toBe("wrong_reviewer");
  });

  it("the named reviewer signed in to another company cannot use the link", async () => {
    const token = await tokenPromise;
    const session = await sessionFor("user-a-reviewer", "co-beta");
    const result = await actOnApprovalForSession(
      APPROVAL_SECRET,
      token,
      session,
      "approve",
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.kind).toBe("wrong_company");
  });
});

describe("/api/v1 role and tenant walls", () => {
  const A = {
    companyId: "co-alpha",
    ownerId: "user-a-owner",
    viewerId: "user-a-viewer",
    reviewerId: "user-a-reviewer",
  };

  function setup() {
    const store = new MemoryMembershipStore();
    store.add(A.companyId, A.ownerId, "owner");
    store.add(A.companyId, A.viewerId, "viewer");
    store.add(A.companyId, A.reviewerId, "reviewer");
    const { door, adapter } = createFakeDoor({
      companyId: A.companyId,
      userId: A.ownerId,
      role: "owner",
    });
    // Door authority re-check is per member; register every session identity.
    adapter.addMember(A.companyId, A.viewerId, "viewer");
    adapter.addMember(A.companyId, A.reviewerId, "reviewer");
    const resolve = async (session: Session) =>
      resolveTenant(session, store);
    return { door, adapter, resolve, store };
  }

  it("refuses without a session", async () => {
    const { door, resolve } = setup();
    const res = await handleApi(
      { door, approvalSecret: APPROVAL_SECRET, resolve },
      {
        method: "GET",
        path: "/api/v1/transactions",
        query: { month: "2026-11" },
        session: null,
      },
    );
    expect(res.status).toBe(401);
  });

  it("refuses when the session has no active company", async () => {
    const { door, resolve } = setup();
    const res = await handleApi(
      { door, approvalSecret: APPROVAL_SECRET, resolve },
      {
        method: "GET",
        path: "/api/v1/transactions",
        query: { month: "2026-11" },
        session: { userId: A.viewerId },
      },
    );
    expect(res.status).toBe(403);
  });

  it("viewer can list transactions", async () => {
    const { door, resolve } = setup();
    const res = await handleApi(
      { door, approvalSecret: APPROVAL_SECRET, resolve },
      {
        method: "GET",
        path: "/api/v1/transactions",
        query: { month: "2026-11" },
        session: { userId: A.viewerId, activeCompanyId: A.companyId },
      },
    );
    expect(res.status).toBe(200);
    expect(res.json.ok).toBe(true);
  });

  it("viewer cannot record an expense", async () => {
    const { door, resolve } = setup();
    const res = await handleApi(
      { door, approvalSecret: APPROVAL_SECRET, resolve },
      {
        method: "POST",
        path: "/api/v1/expenses",
        body: {
          amount: "10.00",
          currency: "PKR",
          vendor: "Shop",
          category: "supplies",
          occurredOn: "2026-11-05",
          idempotencyKey: "viewer-try-01",
        },
        session: { userId: A.viewerId, activeCompanyId: A.companyId },
      },
    );
    expect(res.status).toBe(403);
    expect(String(res.json.error)).toMatch(/permission/i);
  });

  it("a body that names another company is refused", async () => {
    const { door, resolve } = setup();
    const res = await handleApi(
      { door, approvalSecret: APPROVAL_SECRET, resolve },
      {
        method: "POST",
        path: "/api/v1/expenses",
        body: {
          amount: "10.00",
          currency: "PKR",
          vendor: "Shop",
          category: "supplies",
          occurredOn: "2026-11-05",
          idempotencyKey: "forged-co-01",
          companyId: "co-beta",
        },
        session: { userId: A.ownerId, activeCompanyId: A.companyId },
      },
    );
    expect(res.status).toBe(400);
    expect(String(res.json.error)).toMatch(/company/i);
  });

  it("a removed member is refused on the next request", async () => {
    const { door, resolve, store } = setup();
    store.remove(A.companyId, A.viewerId);
    const res = await handleApi(
      { door, approvalSecret: APPROVAL_SECRET, resolve },
      {
        method: "GET",
        path: "/api/v1/transactions",
        query: { month: "2026-11" },
        session: { userId: A.viewerId, activeCompanyId: A.companyId },
      },
    );
    expect(res.status).toBe(403);
  });

  it("approval route binds the session to the named reviewer", async () => {
    const { door, resolve } = setup();
    const token = await mintApproval(APPROVAL_SECRET, {
      matterId: "m-api",
      companyId: A.companyId,
      reviewerId: A.reviewerId,
      summary: "Approve",
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    });
    const wrong = await handleApi(
      { door, approvalSecret: APPROVAL_SECRET, resolve },
      {
        method: "POST",
        path: "/api/v1/approvals",
        body: { action: "approve", token: encodeToken(token) },
        session: { userId: A.ownerId, activeCompanyId: A.companyId },
      },
    );
    expect(wrong.status).toBe(403);

    const right = await handleApi(
      { door, approvalSecret: APPROVAL_SECRET, resolve },
      {
        method: "POST",
        path: "/api/v1/approvals",
        body: { action: "approve", token: encodeToken(token) },
        session: { userId: A.reviewerId, activeCompanyId: A.companyId },
      },
    );
    expect(right.status).toBe(200);
    expect(right.json.status).toBe("approved");
  });
});

describe("sessionForLink feeds the tenant module", () => {
  it("produces a Session the membership store accepts", async () => {
    const store = new MemoryMembershipStore();
    store.add("co-alpha", "user-a-owner", "owner");
    const link = {
      phoneE164: "+15550001111",
      companyId: "co-alpha",
      userId: "user-a-owner",
      role: "owner" as const,
      active: true,
    };
    const session = sessionForLink(link);
    const tenant = await resolveTenant(session, store);
    expect(tenant).toEqual({
      companyId: "co-alpha",
      userId: "user-a-owner",
      role: "owner",
    });
  });
});
