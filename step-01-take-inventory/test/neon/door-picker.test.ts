import { describe, expect, it } from "vitest";
import type { SqlQuery } from "../../src/dsor/adapters/native-neon";
import { createFakeDoor } from "../../src/dsor";
import { createDoorPicker } from "../../src/neon/door-picker";

const company = { companyId: "co-demo-shop", userId: "slice-owner", role: "owner" as const };
const loadCtx = { companyId: "co-load-007", userId: "load-owner-7", role: "owner" as const };

function fakeQuery() {
  const calls: string[] = [];
  const query = (async (text: string) => {
    calls.push(text);
    // The door's authority re-check must find the membership before it reads.
    if (text.includes("FROM memberships")) return [{ user_id: loadCtx.userId }];
    return [];
  }) as unknown as SqlQuery;
  return { calls, query };
}

describe("door picker", () => {
  const fallback = createFakeDoor(company).door;

  it("serves a load company from Neon and everyone else from the live door", () => {
    const { query } = fakeQuery();
    const pick = createDoorPicker({
      fallback,
      query,
      neonForLoadCompanies: true,
      controls: [],
    });

    const loadDoor = pick("co-load-007");
    expect(loadDoor).not.toBe(fallback);
    expect(loadDoor.adapterId).toBe("native-neon");
    expect(pick("co-demo-shop")).toBe(fallback);
    expect(pick("")).toBe(fallback);
  });

  it("builds one door per company, not one per call", () => {
    const { query } = fakeQuery();
    const pick = createDoorPicker({ fallback, query, neonForLoadCompanies: true });
    expect(pick("co-load-007")).toBe(pick("co-load-007"));
    expect(pick("co-load-007")).not.toBe(pick("co-load-008"));
  });

  it("stays on the live door without the query or without the setting", () => {
    const { query } = fakeQuery();
    const noQuery = createDoorPicker({ fallback, neonForLoadCompanies: true });
    expect(noQuery("co-load-007")).toBe(fallback);

    const switchedOff = createDoorPicker({ fallback, query, neonForLoadCompanies: false });
    expect(switchedOff("co-load-007")).toBe(fallback);
  });

  it("runs the same command pipeline against Neon, company-scoped", async () => {
    const { calls, query } = fakeQuery();
    const pick = createDoorPicker({ fallback, query, neonForLoadCompanies: true });
    const rows = await pick("co-load-007").listTransactions(loadCtx, "2026-11");

    expect(rows).toEqual([]);
    // authority first, then a read filtered by the session's company
    expect(calls[0]).toContain("FROM memberships");
    expect(calls[0]).toContain("company_id = $1");
    expect(calls[1]).toContain("FROM transactions");
    expect(calls[1]).toContain("company_id = $1");
    expect(calls[1]).toContain("date LIKE");
  });
});
