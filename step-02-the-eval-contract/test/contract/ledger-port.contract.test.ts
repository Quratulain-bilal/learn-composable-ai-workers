import { describe, expect, it } from "vitest";
import type { LedgerPort, TenantContext } from "../../src/dsor/port";
import { DsorDoor as Door } from "../../src/dsor/door";
import { FakeLedgerAdapter } from "../../src/dsor/adapters/fake";
import {
  EncryptedMemoryTokenStore,
  QuickBooksLedgerAdapter,
} from "../../src/dsor/adapters/quickbooks";
import { FakeQboVendor } from "../../src/dsor/adapters/quickbooks-fake";
import {
  EncryptedMemoryXeroTokenStore,
  XeroLedgerAdapter,
} from "../../src/dsor/adapters/xero";
import { FakeXeroVendor } from "../../src/dsor/adapters/xero-fake";

/**
 * Contract suite: every LedgerPort adapter must pass these tests.
 * The fake adapter runs always; the native-neon adapter is added to the
 * list below once its query executor is wired (step 20).
 */

const companyA: TenantContext = { companyId: "co-a", userId: "user-a", role: "owner" };
const companyB: TenantContext = { companyId: "co-b", userId: "user-b", role: "owner" };

interface AdapterFixture {
  name: string;
  build: () => {
    port: LedgerPort;
    door: Door;
    seed: (ctx: TenantContext) => Promise<void>;
    /** Present when the fixture's port is the fake adapter (for inspection). */
    fake?: FakeLedgerAdapter;
  };
}

const fixtures: AdapterFixture[] = [
  {
    name: "fake",
    build: () => {
      const port = new FakeLedgerAdapter();
      const door = new Door({ port });
      const seed = async (ctx: TenantContext) => {
        port.addMember(ctx.companyId, ctx.userId, ctx.role);
        port.seedTransactions(ctx.companyId, [
          {
            id: "t1",
            date: "2026-11-03",
            vendor: "Metro Flour",
            amount: "4250.00",
            currency: "PKR",
            category: "supplies",
          },
        ]);
      };
      return { port, door, seed, fake: port };
    },
  },
  // native-neon joins this list when NEON_DATABASE_URL is available in CI.
  {
    // Step 45: the external adapter passes the same contract tests as the
    // others. Here it talks to the fake vendor; the same suite runs against
    // the QuickBooks sandbox in a nightly/manual job (docs/architecture.md).
    name: "quickbooks-online (fake vendor)",
    build: () => {
      const vendor = new FakeQboVendor();
      const tokens = new EncryptedMemoryTokenStore(new Uint8Array(32).fill(7));
      const members = new Set<string>();
      const realms = new Map<string, string>();
      const port = new QuickBooksLedgerAdapter({
        client: vendor,
        tokens,
        authority: { hasMember: (companyId, userId) => members.has(`${companyId}:${userId}`) },
        realms: { connectedRealm: (companyId) => realms.get(companyId) ?? null },
        sleep: async () => {},
      });
      const door = new Door({ port });
      const seed = async (ctx: TenantContext) => {
        members.add(`${ctx.companyId}:${ctx.userId}`);
        const realm = `realm-${ctx.companyId}`;
        realms.set(ctx.companyId, realm);
        await tokens.put(ctx.companyId, {
          accessToken: `access-${ctx.companyId}`,
          refreshToken: `refresh-${ctx.companyId}`,
          realmId: realm,
          expiresAt: "2099-01-01T00:00:00Z",
        });
        vendor.seedEntry(realm, {
          date: "2026-11-03",
          vendor: "Metro Flour",
          amount: "4250.00",
          account: "supplies",
        });
      };
      return { port, door, seed };
    },
  },
  {
    // Step 45: the second external adapter, same suite. The fake vendor keeps
    // CI fast; the real Xero demo company is checked by scripts/xero-smoke.mjs.
    name: "xero (fake vendor)",
    build: () => {
      const vendor = new FakeXeroVendor();
      const tokens = new EncryptedMemoryXeroTokenStore(new Uint8Array(32).fill(5));
      const members = new Set<string>();
      const tenants = new Map<string, string>();
      const port = new XeroLedgerAdapter({
        client: vendor,
        tokens,
        authority: { hasMember: (companyId, userId) => members.has(`${companyId}:${userId}`) },
        tenants: { connectedTenant: (companyId) => tenants.get(companyId) ?? null },
        sleep: async () => {},
      });
      const door = new Door({ port });
      const seed = async (ctx: TenantContext) => {
        members.add(`${ctx.companyId}:${ctx.userId}`);
        const tenantId = `tenant-${ctx.companyId}`;
        tenants.set(ctx.companyId, tenantId);
        await tokens.put(ctx.companyId, {
          accessToken: `access-${ctx.companyId}`,
          tenantId,
          expiresAt: "2099-01-01T00:00:00Z",
        });
        vendor.seedBankTransaction(tenantId, {
          date: "2026-11-03",
          contact: "Metro Flour",
          total: "4250.00",
          accountCode: "300",
        });
      };
      return { port, door, seed };
    },
  },
];

describe.each(fixtures)("contract: $name adapter", ({ build }) => {
  it("lists accounts only for the caller's company", async () => {
    const { door, seed } = build();
    await seed(companyA);
    const accounts = await door.listAccounts(companyA);
    expect(accounts.length).toBeGreaterThan(0);
    expect(accounts.every((a) => typeof a.name === "string")).toBe(true);
  });

  it("lists transactions only for the caller's company and month", async () => {
    const { door, seed } = build();
    await seed(companyA);
    const txns = await door.listTransactions(companyA, "2026-11");
    expect(txns).toHaveLength(1);
    expect(txns[0]?.vendor).toBe("Metro Flour");
    const otherMonth = await door.listTransactions(companyA, "2026-10");
    expect(otherMonth).toHaveLength(0);
  });

  it("recheckAuthority recognises a member and rejects a stranger", async () => {
    const { port, seed } = build();
    await seed(companyA);
    expect(await port.recheckAuthority(companyA)).toBe(true);
    expect(await port.recheckAuthority({ companyId: "co-a", userId: "stranger", role: "owner" })).toBe(
      false,
    );
  });

  it("posts entries once; a repeated idempotency key never posts twice", async () => {
    const { door, seed } = build();
    await seed(companyA);
    const entries = [
      { date: "2026-11-03", account: "supplies", debit: "4250.00", currency: "PKR" as const },
    ];
    const first = await door.postEntries(companyA, "2026-11", entries, "key-00000001");
    expect(first.outcome).toBe("posted");
    expect(first.entryCount).toBe(1);

    const second = await door.postEntries(companyA, "2026-11", entries, "key-00000001");
    expect(second.outcome).not.toBe("posted");
    expect(second.entryCount).toBe(0);
  });

  it("refuses money that is not an exact decimal with a currency", async () => {
    const { door, seed } = build();
    await seed(companyA);
    const bad = await door.postEntries(
      companyA,
      "2026-11",
      [{ date: "2026-11-03", account: "supplies", debit: "10.999", currency: "PKR" }],
      "key-00000002",
    );
    expect(bad.outcome).toBe("refused");
  });

  it("attaches a document once; the same hash is a duplicate", async () => {
    const { door, seed } = build();
    await seed(companyA);
    const doc = { expenseId: "exp-1", contentHash: "abc123", contentType: "image/jpeg", bytes: 1024 };
    const first = await door.attachDocument(companyA, doc);
    expect(first.duplicate).toBe(false);
    const second = await door.attachDocument(companyA, doc);
    expect(second.duplicate).toBe(true);
    expect(second.documentId).toBe(first.documentId);
  });

  it("closes a period once; a second close is a duplicate", async () => {
    const { door, seed } = build();
    await seed(companyA);
    const first = await door.closePeriod(companyA, "2026-11", "key-00000003");
    expect(first.outcome).toBe("posted");
    const second = await door.closePeriod(companyA, "2026-11", "key-00000004");
    expect(second.outcome).toBe("duplicate");
  });

  it("records a decision before the answer leaves the door", async () => {
    const { door, fake, seed } = build();
    await seed(companyA);
    await door.postEntries(
      companyA,
      "2026-11",
      [{ date: "2026-11-03", account: "supplies", debit: "10.00", currency: "PKR" }],
      "key-00000005",
    );
    if (fake) {
      const decisions = fake.decisionsFor(companyA.companyId);
      expect(decisions.length).toBeGreaterThan(0);
      const last = decisions[decisions.length - 1];
      expect(last?.command).toBe("postEntries");
      expect(last?.outcome).toBe("posted");
    }
  });

  it("never lets one company reach another company's records", async () => {
    const { door, fake, seed } = build();
    await seed(companyA);
    await seed(companyB);

    // B's transactions are invisible to A
    const seenByA = await door.listTransactions(companyA, "2026-11");
    const seenByB = await door.listTransactions(companyB, "2026-11");
    expect(seenByA).toHaveLength(1);
    expect(seenByB).toHaveLength(1);
    // Same shape, but posting with A's context cannot close B's period
    await door.closePeriod(companyA, "2026-11", "key-00000006");
    if (fake) {
      expect(fake.isPeriodClosed(companyA.companyId, "2026-11")).toBe(true);
      expect(fake.isPeriodClosed(companyB.companyId, "2026-11")).toBe(false);
    }
  });
});
