import { describe, expect, it } from "vitest";
import { SANDBOX_PREFIX, SandboxFarm } from "../../src/platform/sandbox";

/**
 * Step 47: the sandbox tenant - made-up data only, no path to a real
 * customer's records, reset nightly.
 */

const entry = {
  date: "2026-12-10",
  account: "supplies",
  debit: "100.00",
  currency: "PKR" as const,
};

describe("sandbox tenant", () => {
  it("serves made-up data only, to its own sandbox company", async () => {
    const farm = new SandboxFarm();
    const s = farm.create("visit-1");
    expect(s.companyId).toBe(`${SANDBOX_PREFIX}visit-1`);
    const rows = await s.door.listTransactions(s.ctx, "2026-12");
    expect(rows.map((r) => r.vendor)).toContain("Made-up Fabric Supplier");
  });

  it("refuses a real company's context - the sandbox cannot reach real books", async () => {
    const farm = new SandboxFarm();
    const s = farm.create("visit-1");
    await expect(
      s.door.listTransactions(
        { companyId: "co-real", userId: "owner-of-real", role: "owner" },
        "2026-12",
      ),
    ).rejects.toMatchObject({ code: "tenant_mismatch" });
  });

  it("two sandboxes never share data", async () => {
    const farm = new SandboxFarm();
    const a = farm.create("visit-a");
    const b = farm.create("visit-b");
    await a.door.postEntries(a.ctx, "2026-12", [entry], "sandbox-key-0001");
    expect(await a.door.listTransactions(a.ctx, "2026-12")).toHaveLength(4);
    expect(await b.door.listTransactions(b.ctx, "2026-12")).toHaveLength(3);
  });

  it("the nightly reset starts the next visit clean", async () => {
    const farm = new SandboxFarm();
    const first = farm.create("visit-1");
    await first.door.postEntries(first.ctx, "2026-12", [entry], "sandbox-key-0002");
    expect(farm.resetAll()).toBe(1);
    const again = farm.create("visit-1");
    expect(await again.door.listTransactions(again.ctx, "2026-12")).toHaveLength(3);
  });
});
