import { describe, expect, it } from "vitest";
import {
  EncryptedMemoryXeroTokenStore,
  XeroLedgerAdapter,
  type XeroTokens,
} from "../../src/dsor/adapters/xero";
import { FakeXeroVendor } from "../../src/dsor/adapters/xero-fake";
import { DsorDoor } from "../../src/dsor/door";
import { DsorRefusal, type TenantContext } from "../../src/dsor/port";

/**
 * Step 45: the second external adapter's own rules - per-company encrypted
 * tokens, the tenant checked every call, OUTCOME_UNKNOWN reconciled by
 * lookup, rate limits respected, declared gaps stated.
 */

const KEY = new Uint8Array(32).fill(3);
const A: TenantContext = { companyId: "co-alpha", userId: "user-a", role: "owner" };
const B: TenantContext = { companyId: "co-beta", userId: "user-b", role: "owner" };

async function setup() {
  const vendor = new FakeXeroVendor();
  const tokens = new EncryptedMemoryXeroTokenStore(KEY);
  const members = new Set<string>();
  const tenants = new Map<string, string>();
  const adapter = new XeroLedgerAdapter({
    client: vendor,
    tokens,
    authority: { hasMember: (companyId, userId) => members.has(`${companyId}:${userId}`) },
    tenants: { connectedTenant: (companyId) => tenants.get(companyId) ?? null },
    sleep: async () => {},
  });
  const door = new DsorDoor({ port: adapter });
  const connect = async (ctx: TenantContext) => {
    members.add(`${ctx.companyId}:${ctx.userId}`);
    const tenantId = `tenant-${ctx.companyId}`;
    tenants.set(ctx.companyId, tenantId);
    await tokens.put(ctx.companyId, {
      accessToken: `access-${ctx.companyId}`,
      tenantId,
      expiresAt: "2099-01-01T00:00:00Z",
    });
    return tenantId;
  };
  return { vendor, tokens, tenants, adapter, door, connect };
}

const entry = {
  date: "2026-12-10",
  account: "300",
  debit: "1500.00",
  currency: "PKR" as const,
  vendor: "Mehran Traders",
};

describe("xero adapter", () => {
  it("stores each company's tokens under its own key, encrypted", async () => {
    const { tokens, connect } = await setup();
    await connect(A);
    expect(await tokens.get("co-alpha")).not.toBeNull();
    expect(await tokens.get("co-beta")).toBeNull();
    expect(tokens.rawFor("co-alpha")).not.toContain("access-co-alpha");
  });

  it("never lets one company's token reach another company's organisation", async () => {
    const { vendor, door, connect } = await setup();
    await connect(A);
    await connect(B);
    await door.listAccounts(A);
    await door.listAccounts(B);
    expect(new Set(vendor.requests.map((r) => r.tenantId))).toEqual(
      new Set(["tenant-co-alpha", "tenant-co-beta"]),
    );
    await expect(
      door.listAccounts({ companyId: "co-beta", userId: "user-a", role: "owner" }),
    ).rejects.toThrow(DsorRefusal);
  });

  it("refuses when the connected organisation is not the company's setting", async () => {
    const { tenants, door, connect } = await setup();
    await connect(A);
    tenants.set("co-alpha", "tenant-somebody-else");
    await expect(door.listAccounts(A)).rejects.toMatchObject({ code: "authority_failed" });
  });

  it("a timeout after the write is UNKNOWN and reconciliation settles it", async () => {
    const { vendor, adapter, door, connect } = await setup();
    await connect(A);
    vendor.timeoutNextAfterWrite();
    const result = await door.postEntries(A, "2026-12", [entry], "key-xero-after");
    expect(result.outcome).toBe("unknown");
    expect(await adapter.reconcile(A, "key-xero-after", "2026-12")).toBe("posted");
  });

  it("a timeout before the write goes to a person, never retried blindly", async () => {
    const { vendor, adapter, door, connect } = await setup();
    await connect(A);
    vendor.timeoutNextBeforeWrite();
    const first = await door.postEntries(A, "2026-12", [entry], "key-xero-before");
    expect(first.outcome).toBe("unknown");
    const again = await door.postEntries(A, "2026-12", [entry], "key-xero-before");
    expect(again.outcome).toBe("unknown");
    expect(vendor.manualJournalCount("tenant-co-alpha")).toBe(0);
    expect(await adapter.reconcile(A, "key-xero-before", "2026-12")).toBe("needs_person");
  });

  it("respects a rate limit and declares its gaps", async () => {
    const { vendor, adapter, door, connect } = await setup();
    await connect(A);
    vendor.rateLimitNext(0);
    expect((await door.listAccounts(A)).length).toBeGreaterThan(0);
    expect(vendor.rateLimitedCount()).toBe(1);
    expect(adapter.declares.downstreamIdempotencyKey).toMatch(/partial/);
    expect(adapter.declares.periodClose).toMatch(/partial/);
  });

  it("refreshes an expired token through the injected refresh", async () => {
    const vendor = new FakeXeroVendor();
    const tokens = new EncryptedMemoryXeroTokenStore(KEY);
    const tenants = new Map([["co-alpha", "tenant-co-alpha"]]);
    let refreshed = 0;
    const adapter = new XeroLedgerAdapter({
      client: vendor,
      tokens,
      authority: { hasMember: () => true },
      tenants: { connectedTenant: (c) => tenants.get(c) ?? null },
      refresh: async (old: XeroTokens) => {
        refreshed += 1;
        return { ...old, accessToken: "fresh", expiresAt: "2099-01-01T00:00:00Z" };
      },
      sleep: async () => {},
    });
    await tokens.put("co-alpha", {
      accessToken: "expired",
      tenantId: "tenant-co-alpha",
      expiresAt: "2000-01-01T00:00:00Z",
    });
    await adapter.listAccounts(A);
    expect(refreshed).toBe(1);
    expect((await tokens.get("co-alpha"))?.accessToken).toBe("fresh");
  });
});
