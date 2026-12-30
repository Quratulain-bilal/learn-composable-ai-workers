import { describe, expect, it } from "vitest";
import { MemoryDutyStore, NeonDutyStore, DutyRecord, type DutyRecord as Duty } from "../../src/duties/index.ts";
import { memoryTenantSql } from "../../src/records/tenant-sql.ts";

// Step 5 cross-tenant suite: the duty record obeys the same wall.
// Crescent Sweets has its own duty IDs; nothing of Bilal's reaches Nadia.

const SUNRISE = "org:sunrise-bakery";
const CRESCENT = "org:crescent-sweets";

function duty(orgId: string, name: string): Duty {
  return DutyRecord.parse({
    orgId,
    dutyId: "watch-bills",
    name,
    version: 1,
    status: "active",
    ownerId: orgId === SUNRISE ? "user-nadia" : "user-bilal",
    scope: { sources: ["mail/one"], suppliers: ["Metro Flour"], actions: ["read"] },
    schedule: ["0 8 * * *"],
    events: ["supplier-email"],
    envelope: {
      approvals: ["payment.run"],
      autoApproveBelowMinor: 0,
      quietHours: { start: "22:00", end: "07:00" },
      stopConditions: ["owner.cancel"],
      targetLevel: 1,
    },
    evidence: [],
    unresolved: [],
    createdAt: "t",
    updatedAt: "t",
  });
}

type Row = Record<string, unknown>;

function fakeNeon() {
  const heads: Row[] = [];
  const versions: Row[] = [];
  const statements: Array<{ text: string; params: unknown[] }> = [];
  const tenant = memoryTenantSql(async (org, text, params) => {
    statements.push({ text, params });
    if (params[0] !== org) throw new Error(`unscoped statement for ${org}`);
    if (/insert into duties/i.test(text)) {
      heads.push({ org_id: params[0], duty_id: params[1], version: params[3] });
      return [];
    }
    if (/insert into duty_versions/i.test(text)) {
      if (!versions.some((v) => v.org_id === org && v.duty_id === params[1] && v.version === params[2])) {
        versions.push({ org_id: params[0], duty_id: params[1], version: params[2], record: params[3] });
      }
      return [];
    }
    if (/from duty_versions/i.test(text)) {
      let rows = versions.filter((v) => v.org_id === org); // the RLS rule
      if (/\bduty_id\s*=\s*\$2/.test(text)) rows = rows.filter((v) => v.duty_id === params[1]);
      rows = [...rows].sort((a, b) => Number(a.version) - Number(b.version));
      if (/version desc/i.test(text)) rows.reverse();
      if (/distinct on \(duty_id\)/i.test(text)) {
        const seen = new Set<unknown>();
        return rows.filter((row) => (seen.has(row.duty_id) ? false : (seen.add(row.duty_id), true)));
      }
      if (/limit 1/i.test(text)) return rows.slice(0, 1);
      return rows;
    }
    return [];
  });
  return { tenant, heads, versions, statements };
}

describe("cross-tenant: duty versions", () => {
  it("the memory store keeps the same duty ID apart for two tenants", async () => {
    const store = new MemoryDutyStore();
    await store.put(duty(SUNRISE, "Nadia's bills"));
    await store.put(duty(CRESCENT, "Bilal's bills"));
    expect((await store.get(SUNRISE, "watch-bills"))?.name).toBe("Nadia's bills");
    expect((await store.get(CRESCENT, "watch-bills"))?.name).toBe("Bilal's bills");
    expect(await store.get("org:other-shop", "watch-bills")).toBeNull();
    expect((await store.list(SUNRISE)).map((entry) => entry.name)).toEqual(["Nadia's bills"]);
  });

  it("the Neon store reads only the tenant's rows, even with the same duty ID", async () => {
    const fake = fakeNeon();
    const store = new NeonDutyStore(fake.tenant);
    await store.put(duty(SUNRISE, "Nadia's bills"));
    await store.put(duty(CRESCENT, "Bilal's bills"));

    expect((await store.get(SUNRISE, "watch-bills"))?.name).toBe("Nadia's bills");
    expect((await store.get(CRESCENT, "watch-bills"))?.name).toBe("Bilal's bills");
    expect((await store.list(CRESCENT)).map((entry) => entry.name)).toEqual(["Bilal's bills"]);
    expect(await store.history(SUNRISE, "watch-bills")).toHaveLength(1);
    expect(fake.versions).toHaveLength(2);
    expect(fake.statements.every((s) => s.params[0] === SUNRISE || s.params[0] === CRESCENT)).toBe(true);
  });

  it("refuses a tenant that did not come from identity", async () => {
    const store = new MemoryDutyStore();
    await expect(store.get("sunrise-bakery", "watch-bills")).rejects.toThrow(/identity/);
    const neon = new NeonDutyStore(fakeNeon().tenant);
    await expect(neon.list("")).rejects.toThrow(/identity/);
  });
});
