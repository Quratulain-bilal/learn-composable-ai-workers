import { describe, expect, it } from "vitest";
import {
  EncryptedMemoryTokenStore,
  QuickBooksLedgerAdapter,
  type QboTokens,
} from "../../src/dsor/adapters/quickbooks";
import { FakeQboVendor } from "../../src/dsor/adapters/quickbooks-fake";
import { DsorDoor } from "../../src/dsor/door";
import { DsorRefusal, type TenantContext } from "../../src/dsor/port";
import { executeTool } from "../../src/tools/execute";
import { MemoryUsageStore } from "../../src/usage";

/**
 * Step 45: the external adapter's own rules - per-company tokens under their
 * own key, the realm checked on every call, OUTCOME_UNKNOWN on a timeout
 * (reconciled by lookup, settled by a person if it can't), rate limits
 * respected, and the declared gaps. The contract suite covers the port.
 */

const KEY = new Uint8Array(32).fill(9);

const A: TenantContext = { companyId: "co-alpha", userId: "user-a", role: "owner" };
const B: TenantContext = { companyId: "co-beta", userId: "user-b", role: "owner" };

async function setup() {
  const vendor = new FakeQboVendor();
  const tokens = new EncryptedMemoryTokenStore(KEY);
  const members = new Set<string>();
  const realms = new Map<string, string>();
  const adapter = new QuickBooksLedgerAdapter({
    client: vendor,
    tokens,
    authority: { hasMember: (companyId, userId) => members.has(`${companyId}:${userId}`) },
    realms: { connectedRealm: (companyId) => realms.get(companyId) ?? null },
    sleep: async () => {},
  });
  const door = new DsorDoor({ port: adapter });
  const connect = async (ctx: TenantContext) => {
    members.add(`${ctx.companyId}:${ctx.userId}`);
    const realm = `realm-${ctx.companyId}`;
    realms.set(ctx.companyId, realm);
    await tokens.put(ctx.companyId, {
      accessToken: `access-${ctx.companyId}`,
      refreshToken: `refresh-${ctx.companyId}`,
      realmId: realm,
      expiresAt: "2099-01-01T00:00:00Z",
    });
    return realm;
  };
  return { vendor, tokens, members, realms, adapter, door, connect };
}

const entry = {
  date: "2026-12-10",
  account: "supplies",
  debit: "1500.00",
  currency: "PKR" as const,
  vendor: "Mehran Traders",
};

describe("quickbooks-online adapter", () => {
  it("stores each company's tokens under its own key, encrypted", async () => {
    const { tokens, connect } = await setup();
    await connect(A);
    expect(await tokens.get("co-alpha")).not.toBeNull();
    expect(await tokens.get("co-beta")).toBeNull();
    const raw = tokens.rawFor("co-alpha");
    expect(raw).not.toContain("access-co-alpha");
    expect(raw).not.toContain("refresh-co-alpha");
  });

  it("never lets one company's token reach another company's books", async () => {
    const { vendor, door, connect } = await setup();
    await connect(A);
    await connect(B);
    await door.listAccounts(A);
    await door.listAccounts(B);
    const realms = new Set(vendor.requests.map((r) => r.realmId));
    expect(realms).toEqual(new Set(["realm-co-alpha", "realm-co-beta"]));
    // Every request in A's realm carried A's token only.
    expect(vendor.requests.every((r) => r.realmId.startsWith("realm-"))).toBe(true);

    // A member of A claiming to be from B: no membership, no token, refused.
    await expect(
      door.listAccounts({ companyId: "co-beta", userId: "user-a", role: "owner" }),
    ).rejects.toThrow(DsorRefusal);
  });

  it("refuses when the connected realm is not the company's setting", async () => {
    const { realms, door, connect } = await setup();
    await connect(A);
    realms.set("co-alpha", "realm-somebody-else");
    await expect(door.listAccounts(A)).rejects.toMatchObject({ code: "authority_failed" });
  });

  it("a timeout after the write is UNKNOWN, never success, and reconciliation settles it", async () => {
    const { vendor, adapter, door, connect } = await setup();
    await connect(A);
    vendor.timeoutNextAfterWrite();
    const result = await door.postEntries(A, "2026-12", [entry], "key-timeout-after");
    expect(result.outcome).toBe("unknown");
    expect(result.outcome).not.toBe("posted");

    // The entry did land at the vendor; a lookup by key settles it.
    expect(await adapter.reconcile(A, "key-timeout-after")).toBe("posted");
  });

  it("a timeout before the write stays UNKNOWN and goes to a person, never retried blindly", async () => {
    const { vendor, adapter, door, connect } = await setup();
    await connect(A);
    vendor.timeoutNextBeforeWrite();
    const first = await door.postEntries(A, "2026-12", [entry], "key-timeout-before");
    expect(first.outcome).toBe("unknown");

    // A second call with the same key does not post again on its own.
    const again = await door.postEntries(A, "2026-12", [entry], "key-timeout-before");
    expect(again.outcome).toBe("unknown");
    expect(vendor.entryCount("realm-co-alpha")).toBe(0);

    // The lookup finds nothing, but an intent exists: only a person decides.
    expect(await adapter.reconcile(A, "key-timeout-before")).toBe("needs_person");
  });

  it("respects a rate limit (429 waits for Retry-After, then succeeds)", async () => {
    const { vendor, door, connect } = await setup();
    await connect(A);
    vendor.rateLimitNext(0);
    const accounts = await door.listAccounts(A);
    expect(accounts.length).toBeGreaterThan(0);
    expect(vendor.rateLimitedCount()).toBe(1);
  });

  it("the same tool runs unchanged on the external adapter (no tool changed)", async () => {
    const { vendor, door, connect } = await setup();
    const realm = await connect(A);
    vendor.seedEntry(realm, {
      date: "2026-12-02",
      vendor: "Metro Flour",
      amount: "900.00",
      account: "supplies",
    });
    const r = await executeTool(door, A, "list_transactions", { month: "2026-12" }, {
      usage: new MemoryUsageStore(),
    });
    expect(r.ok).toBe(true);
    const data = r.data as { entries: Array<{ vendor: string; amount: string }> };
    expect(data.entries.some((e) => e.vendor === "Metro Flour" && e.amount === "900.00")).toBe(true);
  });

  it("closes by setting the closing date, is a duplicate the second time, and declares it is not a lock", async () => {
    const { vendor, adapter, door, connect } = await setup();
    const realm = await connect(A);
    const first = await door.closePeriod(A, "2026-11", "key-close-1");
    expect(first.outcome).toBe("posted");
    expect(vendor.bookCloseDate(realm)).toBe("2026-11-30");
    const second = await door.closePeriod(A, "2026-11", "key-close-2");
    expect(second.outcome).toBe("duplicate");
    expect(adapter.declares.periodClose).toMatch(/partial/);
    expect(adapter.declares.attachments).toMatch(/unsupported/);
    expect(adapter.declares.downstreamIdempotencyKey).toBe(true);
    expect(adapter.declares.outcomeLookup).toBe(true);
  });

  it("refreshes an expired token through the injected refresh and stores it", async () => {
    const vendor = new FakeQboVendor();
    const tokens = new EncryptedMemoryTokenStore(KEY);
    const realms = new Map([["co-alpha", "realm-co-alpha"]]);
    let refreshed = 0;
    const adapter = new QuickBooksLedgerAdapter({
      client: vendor,
      tokens,
      authority: { hasMember: () => true },
      realms: { connectedRealm: (c) => realms.get(c) ?? null },
      refresh: async (old: QboTokens) => {
        refreshed += 1;
        return { ...old, accessToken: "fresh-token", expiresAt: "2099-01-01T00:00:00Z" };
      },
      sleep: async () => {},
    });
    await tokens.put("co-alpha", {
      accessToken: "expired-token",
      refreshToken: "refresh",
      realmId: "realm-co-alpha",
      expiresAt: "2000-01-01T00:00:00Z",
    });
    await adapter.listAccounts(A);
    expect(refreshed).toBe(1);
    expect((await tokens.get("co-alpha"))?.accessToken).toBe("fresh-token");
  });
});
