import { describe, expect, it } from "vitest";
import {
  assertStillAuthorized,
  recheckAuthority,
} from "../../src/long-work/authority";
import { MemoryMembershipStore } from "../../src/tenant";

describe("authority at run time", () => {
  it("allows a reviewer who is still active", async () => {
    const store = new MemoryMembershipStore();
    store.add("co-a", "alice", "reviewer");
    const check = await recheckAuthority({
      lookup: async () => {
        const m = await store.get("co-a", "alice");
        return { role: m?.role ?? null, active: Boolean(m) };
      },
      required: "reviewer",
      action: "approve close",
      who: "alice",
    });
    expect(check.ok).toBe(true);
  });

  it("stops a reviewer demoted mid-run before the approval", async () => {
    const store = new MemoryMembershipStore();
    store.add("co-a", "alice", "reviewer");
    // Demote after the job started.
    store.remove("co-a", "alice");
    store.add("co-a", "alice", "viewer");

    await expect(
      assertStillAuthorized({
        lookup: async () => {
          const m = await store.get("co-a", "alice");
          return { role: m?.role ?? null, active: Boolean(m) };
        },
        required: "reviewer",
        action: "approve close",
        who: "alice",
      }),
    ).rejects.toThrow(/permission_denied: role viewer cannot approve close/);
  });

  it("stops a person removed mid-run", async () => {
    const store = new MemoryMembershipStore();
    store.add("co-a", "alice", "owner");
    store.remove("co-a", "alice");

    const check = await recheckAuthority({
      lookup: async () => {
        const m = await store.get("co-a", "alice");
        return { role: m?.role ?? null, active: Boolean(m) };
      },
      required: "reviewer",
      action: "deliver reports",
      who: "alice",
    });
    expect(check.ok).toBe(false);
    if (!check.ok) {
      expect(check.message).toMatch(/no longer has membership/);
      expect(check.message).toMatch(/deliver reports/);
    }
  });

  it("stops a viewer trying a reviewer step", async () => {
    const store = new MemoryMembershipStore();
    store.add("co-a", "bob", "viewer");
    const check = await recheckAuthority({
      lookup: async () => {
        const m = await store.get("co-a", "bob");
        return { role: m?.role ?? null, active: Boolean(m) };
      },
      required: "reviewer",
      action: "post matches",
      who: "bob",
    });
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.message).toMatch(/role viewer cannot post matches/);
  });
});
