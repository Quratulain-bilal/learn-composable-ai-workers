/**
 * Step 44 — the typed tool: one repeated activity, turned into code.
 *
 * The activity dreaming kept finding: reading the bank's statement format
 * (Date,Description,Debit,Credit,Balance, DD/MM/YYYY) — the worker used to
 * need a model to make sense of a new file. The typed tool is a plain
 * function with typed input and output that calls NO model: this test
 * proves it by making any network call throw.
 *
 * Known gap, stated in the spec (docs/typed-tools/bank-statement-parser.md):
 * the parser stores every bank-export row's amount under `debit`, so the
 * statement's Debit/Credit direction is lost at the transaction level.
 * The behaviour is step 26's frozen, tested behaviour; making balances
 * direction-aware belongs to the step that changes the balance math, not
 * to this tool's first release.
 *
 * Spec: venture/product/docs/typed-tools/bank-statement-parser.md
 */

import { describe, expect, it, vi } from "vitest";
import { parseBankCsv } from "../../src/dsor/import";

const ORIGINAL_CSV = `Date,Description,Debit,Credit,Balance
01/12/2026,Cash deposit,,5000,5000
02/12/2026,Mehran Traders,3500,,1500
03/12/2026,Counter sale,,1200,2700`;

describe("typed tool: bank statement parser", () => {
  it("parses the bank's export with no model and no network call", async () => {
    const fetchSpy = vi.fn(async () => {
      throw new Error("a typed tool must not call a model or the network");
    });
    vi.stubGlobal("fetch", fetchSpy);
    try {
      const parsed = parseBankCsv(ORIGINAL_CSV, "PKR");
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(parsed.ok).toBe(true);
      if (!parsed.ok) return;
      expect(parsed.entries).toEqual([
        { date: "2026-12-01", vendor: "Cash deposit", account: "bank", debit: "5000", currency: "PKR" },
        { date: "2026-12-02", vendor: "Mehran Traders", account: "bank", debit: "3500", currency: "PKR" },
        { date: "2026-12-03", vendor: "Counter sale", account: "bank", debit: "1200", currency: "PKR" },
      ]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("is exact: money stays strings, never floats", () => {
    const parsed = parseBankCsv(
      `Date,Description,Debit,Credit,Balance\n05/12/2026,Split sale,10.10,,100.00`,
      "PKR",
    );
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.entries[0]?.debit).toBe("10.10");
    expect(typeof parsed.entries[0]?.debit).toBe("string");
  });
});
