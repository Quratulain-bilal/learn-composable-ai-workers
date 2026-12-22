import { describe, expect, it } from "vitest";
import { DsorDoor, type Control } from "../../src/dsor/door";
import { DsorRefusal, type TenantContext } from "../../src/dsor/port";
import { FakeLedgerAdapter } from "../../src/dsor/adapters/fake";

const owner: TenantContext = { companyId: "co-a", userId: "user-a", role: "owner" };
const viewer: TenantContext = { companyId: "co-a", userId: "user-v", role: "viewer" };
const stranger: TenantContext = { companyId: "co-b", userId: "user-b", role: "owner" };

const build = (controls?: Control[]) => {
  const adapter = new FakeLedgerAdapter();
  adapter.addMember(owner.companyId, owner.userId, "owner");
  adapter.addMember(owner.companyId, viewer.userId, "viewer");
  adapter.addMember(stranger.companyId, stranger.userId, "owner");
  const door = new DsorDoor({ port: adapter, controls: controls ?? [] });
  return { door, adapter };
};

describe("DsorDoor pipeline", () => {
  it("refuses when there is no verified identity", async () => {
    const { door } = build();
    await expect(
      door.listTransactions({ companyId: "", userId: "", role: "viewer" }, "2026-11"),
    ).rejects.toThrow(DsorRefusal);
    await expect(
      door.listTransactions(undefined as unknown as TenantContext, "2026-11"),
    ).rejects.toThrow(/No verified caller/);
  });

  it("refuses a company ID smuggled in through arguments", async () => {
    const { door } = build();
    // The door's domain methods do not take a company; a raw run with one is refused.
    await expect(
      (door as unknown as { run: (...a: unknown[]) => Promise<unknown> }).run(
        owner,
        "listTransactions",
        "viewer",
        { companyId: "co-b" },
        async () => [],
      ),
    ).rejects.toThrow(/company ID in the arguments/);
  });

  it("refuses when the database no longer recognises the membership", async () => {
    const adapter = new FakeLedgerAdapter();
    // never addMember: authority re-check fails
    const door = new DsorDoor({ port: adapter });
    await expect(door.listAccounts(owner)).rejects.toThrow(/no longer recognises/);
  });

  it("denies a viewer from a destructive command", async () => {
    const { door } = build();
    await expect(
      door.postEntries(
        viewer,
        "2026-11",
        [{ date: "2026-11-03", account: "supplies", debit: "10.00", currency: "PKR" }],
        "key-viewer-1",
      ),
    ).rejects.toThrow(/may not run 'postEntries'/);
  });

  it("lets a viewer read", async () => {
    const { door } = build();
    const accounts = await door.listAccounts(viewer);
    expect(accounts.length).toBeGreaterThan(0);
  });

  it("records a refusal decision when permission is denied", async () => {
    const { door, adapter } = build();
    await expect(
      door.postEntries(
        viewer,
        "2026-11",
        [{ date: "2026-11-03", account: "supplies", debit: "10.00", currency: "PKR" }],
        "key-viewer-2",
      ),
    ).rejects.toThrow(DsorRefusal);
    const decisions = adapter.decisionsFor(owner.companyId);
    const refusal = decisions.find((d) => d.outcome === "refused");
    expect(refusal).toBeDefined();
    expect(refusal?.command).toBe("postEntries");
  });

  it("applies a KSoR control and refuses with the rule that blocked it", async () => {
    const adapter = new FakeLedgerAdapter();
    adapter.addMember(owner.companyId, owner.userId, "owner");
    const door = new DsorDoor({
      port: adapter,
      controls: [
        {
          id: "no-cash-close",
          ruleRef: "month-close-method.md@1",
          allow: (_ctx, args) => args.period !== "2026-12",
          reason: "December is closed only after the stock count.",
        },
      ],
    });
    await expect(door.closePeriod(owner, "2026-12", "key-control-1")).rejects.toThrow(
      /stock count/,
    );
    const decisions = adapter.decisionsFor(owner.companyId);
    const blocked = decisions.find((d) => d.ruleRef === "month-close-method.md@1");
    expect(blocked?.outcome).toBe("refused");
  });

  it("one company's context can never see another company's records", async () => {
    const { door, adapter } = build();
    adapter.seedTransactions(owner.companyId, [
      { id: "t1", date: "2026-11-03", vendor: "Metro Flour", amount: "4250.00", currency: "PKR", category: "supplies" },
    ]);
    adapter.seedTransactions(stranger.companyId, [
      { id: "t2", date: "2026-11-04", vendor: "Other Shop", amount: "999.00", currency: "PKR", category: "supplies" },
    ]);

    const forA = await door.listTransactions(owner, "2026-11");
    const forB = await door.listTransactions(stranger, "2026-11");
    expect(forA.map((t) => t.vendor)).toEqual(["Metro Flour"]);
    expect(forB.map((t) => t.vendor)).toEqual(["Other Shop"]);
  });
});
