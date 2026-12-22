import { describe, expect, it } from "vitest";
import type { SqlQuery } from "../../src/dsor/adapters/native-neon";
import { NeonMembershipStore } from "../../src/tenant/neon";

type Call = { text: string; params: unknown[] };

function makeStore(rows: unknown[]): { calls: Call[]; memberships: NeonMembershipStore } {
  const calls: Call[] = [];
  const query = (async (text: string, params: unknown[] = []) => {
    calls.push({ text, params });
    return rows;
  }) as unknown as SqlQuery;
  return { calls, memberships: new NeonMembershipStore(query) };
}

describe("NeonMembershipStore", () => {
  it("reads one membership by the session's company and user, never by input", async () => {
    const { calls, memberships } = makeStore([
      { company_id: "co-load-007", user_id: "load-owner-7", role: "owner" },
    ]);

    const membership = await memberships.get("co-load-007", "load-owner-7");

    expect(membership).toEqual({
      companyId: "co-load-007",
      userId: "load-owner-7",
      role: "owner",
      active: true,
    });
    expect(calls[0]?.text).toContain("FROM memberships");
    expect(calls[0]?.params).toEqual(["co-load-007", "load-owner-7"]);
  });

  it("returns null when the row is not there", async () => {
    const { memberships } = makeStore([]);
    expect(await memberships.get("co-load-007", "stranger")).toBeNull();
  });

  it("fails closed on a role outside the contract", async () => {
    const { memberships } = makeStore([
      { company_id: "co-load-007", user_id: "load-owner-7", role: "superuser" },
    ]);
    expect(await memberships.get("co-load-007", "load-owner-7")).toBeNull();
  });

  it("lists a user's memberships and drops the unusable rows", async () => {
    const { calls, memberships } = makeStore([
      { company_id: "co-load-001", user_id: "load-owner-1", role: "owner" },
      { company_id: "co-load-002", user_id: "load-owner-1", role: "root" },
    ]);

    const all = await memberships.listForUser("load-owner-1");

    expect(all).toEqual([
      {
        companyId: "co-load-001",
        userId: "load-owner-1",
        role: "owner",
        active: true,
      },
    ]);
    expect(calls[0]?.params).toEqual(["load-owner-1"]);
    expect(calls[0]?.text).toContain("WHERE user_id = $1");
  });
});
