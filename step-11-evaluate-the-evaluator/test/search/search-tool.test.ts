import { describe, expect, it } from "vitest";
import { createFakeDoor } from "../../src/dsor/index.ts";
import { executeTool } from "../../src/tools/execute.ts";
import { MemoryUsageStore } from "../../src/usage.ts";

/**
 * search_documents through the real tool path (the dispatcher customers
 * call), not just the search module: a question the documents cannot
 * answer must abstain, and a question a rule does answer must cite that
 * rule. The VAT abstention is the step 34 manual pass of 2026-12-12,
 * where the old word-overlap matcher cited an unrelated month-close rule.
 */

function ask(question: string) {
  const { door } = createFakeDoor({ companyId: "co-a", userId: "u-owner", role: "owner" });
  const ctx = { companyId: "co-a", userId: "u-owner", role: "owner" as const };
  return executeTool(door, ctx, "search_documents", { question }, {
    usage: new MemoryUsageStore(),
  });
}

interface SearchData {
  kind: "cited" | "abstain";
  hits: Array<{ source: string; document: string; version?: string; quote: string }>;
  message?: string;
}

describe("search_documents through the tool", () => {
  it("abstains on a question no admitted rule answers (manual pass #2)", async () => {
    const r = await ask("What is our VAT registration number?");
    expect(r.ok).toBe(true);
    expect(r.summary).toBe("The documents don't answer this.");
    const data = r.data as SearchData;
    expect(data.kind).toBe("abstain");
    expect(data.hits).toEqual([]);
    expect(data.message).toBe("The documents don't answer this.");
  });

  it("cites the personal-mobile rule for the owner's mobile question (manual pass #1)", async () => {
    const r = await ask("Is the owner's personal mobile a business expense?");
    expect(r.ok).toBe(true);
    const data = r.data as SearchData;
    expect(data.kind).toBe("cited");
    expect(data.hits).toHaveLength(1);
    expect(data.hits[0]!.source).toBe("expert");
    expect(data.hits[0]!.document).toBe("rules/personal-mobile-not-expense");
    expect(data.hits[0]!.version).toMatch(
      /^rules\/personal-mobile-not-expense@20\d{2}-\d{2}-\d{2}$/,
    );
  });

  it("abstains on questions the rules never answer", async () => {
    const questions = [
      "How many employees work in the shop?",
      "When is the annual audit?",
      "Who signed the partnership deed?",
      "What is the capital of France?",
      "Do we give loans to customers?",
    ];
    for (const question of questions) {
      const r = await ask(question);
      expect(r.ok, question).toBe(true);
      const data = r.data as SearchData;
      expect(data.kind, question).toBe("abstain");
      expect(data.hits, question).toEqual([]);
    }
  });

  it("cites the rule a question really is about", async () => {
    const cases: Array<[string, RegExp]> = [
      ["Is electricity a business expense?", /^rules\/electricity-business-expense$/],
      ["What does the policy say about discounts on old stock?", /^rules\/old-stock-discount$/],
      ["Can I claim my phone bill?", /^rules\/personal-mobile-not-expense$/],
      ["When can we close the month?", /^rules\/month-close-/],
      ["Is shop rent deductible?", /^rules\/rent-owned-vs-rented$/],
      ["Udhaar?", /^rules\/udhaar-/],
    ];
    for (const [question, document] of cases) {
      const r = await ask(question);
      expect(r.ok, question).toBe(true);
      const data = r.data as SearchData;
      expect(data.kind, question).toBe("cited");
      expect(data.hits[0]?.document, question).toMatch(document);
    }
  });
});
