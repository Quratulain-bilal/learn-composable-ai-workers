import { describe, expect, it } from "vitest";
import { createFakeDoor } from "../../src/dsor/index.ts";
import { executeTool } from "../../src/tools/execute.ts";
import { MemoryUsageStore } from "../../src/usage.ts";

/**
 * Step 44: the typed tool in the worker's hands. The bank statement is
 * parsed by code (parseBankCsv), never by the model, and posted only
 * through the governed door, for the signed-in company only.
 */

function shop(role: "owner" | "reviewer" | "viewer" = "owner") {
  const { door } = createFakeDoor({ companyId: "co-a", userId: `u-${role}`, role });
  return { door, ctx: { companyId: "co-a", userId: `u-${role}`, role } };
}

const STATEMENT = `Date,Description,Debit,Credit,Balance
01/12/2026,Cash deposit,,5000,5000
02/12/2026,Mehran Traders,3500,,1500
03/12/2026,Counter sale,,1200,2700`;

const importArgs = (over: Record<string, unknown> = {}) => ({
  period: "2026-12",
  csvText: STATEMENT,
  idempotencyKey: "import-2026-12-001",
  ...over,
});

describe("import_bank_statement (the typed tool as a worker tool)", () => {
  it("parses the bank's export by code and posts it for the signed-in company", async () => {
    const { door, ctx } = shop();
    const r = await executeTool(door, ctx, "import_bank_statement", importArgs(), {
      usage: new MemoryUsageStore(),
    });
    expect(r.ok).toBe(true);
    const data = r.data as { posted: boolean; entryCount: number };
    expect(data.posted).toBe(true);
    expect(data.entryCount).toBe(3);
    expect(await door.listTransactions(ctx, "2026-12")).toHaveLength(3);
    // The wall: the same user cannot read another company's books.
    await expect(door.listTransactions({ ...ctx, companyId: "co-b" }, "2026-12")).rejects.toThrow();
  });

  it("a malformed file writes nothing and names the bad row", async () => {
    const { door, ctx } = shop();
    const bad = STATEMENT.replace("02/12/2026,Mehran Traders,3500,,1500", "31/02/2026,Mehran Traders,3500,,1500");
    const r = await executeTool(door, ctx, "import_bank_statement", importArgs({ csvText: bad }), {
      usage: new MemoryUsageStore(),
    });
    expect(r.ok).toBe(false);
    expect(String(r.error)).toMatch(/Row 3/);
    expect(await door.listTransactions(ctx, "2026-12")).toHaveLength(0);
  });

  it("asks about likely duplicates instead of deciding, then posts only after the owner says yes", async () => {
    const { door, ctx } = shop();
    const options = { usage: new MemoryUsageStore() };
    const first = await executeTool(door, ctx, "import_bank_statement", importArgs(), options);
    expect(first.ok).toBe(true);

    // The same file again, new idempotency key: every row is already recorded.
    const again = await executeTool(
      door,
      ctx,
      "import_bank_statement",
      importArgs({ idempotencyKey: "import-2026-12-002" }),
      options,
    );
    expect(again.ok).toBe(true);
    const asked = again.data as { posted: boolean; needsConfirmation: boolean; duplicates: unknown[] };
    expect(asked.posted).toBe(false);
    expect(asked.needsConfirmation).toBe(true);
    expect(asked.duplicates).toHaveLength(3);
    expect(await door.listTransactions(ctx, "2026-12")).toHaveLength(3);

    // Only after the owner confirms does it post.
    const confirmed = await executeTool(
      door,
      ctx,
      "import_bank_statement",
      importArgs({ idempotencyKey: "import-2026-12-002", confirmDuplicates: true }),
      options,
    );
    expect(confirmed.ok).toBe(true);
    expect((confirmed.data as { posted: boolean }).posted).toBe(true);
    expect(await door.listTransactions(ctx, "2026-12")).toHaveLength(6);
  });

  it("a retry with the same key records nothing twice", async () => {
    const { door, ctx } = shop();
    const options = { usage: new MemoryUsageStore() };
    await executeTool(door, ctx, "import_bank_statement", importArgs(), options);
    const retry = await executeTool(door, ctx, "import_bank_statement", importArgs(), options);
    expect(retry.ok).toBe(true);
    expect(await door.listTransactions(ctx, "2026-12")).toHaveLength(3);
  });

  it("a viewer may not import (the role contract is checked in code)", async () => {
    const { door, ctx } = shop("viewer");
    const r = await executeTool(door, ctx, "import_bank_statement", importArgs(), {
      usage: new MemoryUsageStore(),
    });
    expect(r.ok).toBe(false);
    expect(String(r.error)).toMatch(/viewer/);
    expect(await door.listTransactions({ ...ctx, role: "owner" }, "2026-12")).toHaveLength(0);
  });
});
