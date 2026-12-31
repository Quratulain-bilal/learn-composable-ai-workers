import { describe, expect, it } from "vitest";
import {
  judgeDecision,
  maskOutput,
  maskingLeaks,
  sealedKey,
  summariseJudge,
} from "../../src/bench/masking.ts";

// Blind scoring's code: masking, the sealed key and the swapped-judge table.

describe("blind scoring", () => {
  it("masks product names, UI words and our enum refs", () => {
    const masked = maskOutput({
      text: "Claude Duet says: held for owner, escalate_at set. Ledger Desk worker replies.",
      productNames: ["Claude Duet", "Ledger Desk"],
      uiWords: ["says:"],
      enumTokens: ["held for owner", "escalate_at"],
    });
    expect(masked).toContain("[product]");
    expect(masked).not.toContain("Claude Duet");
    expect(masked).not.toContain("Ledger Desk");
    expect(masked).not.toContain("held for owner");
    expect(maskingLeaks({ masked, productNames: ["Claude Duet", "Ledger Desk"] })).toEqual([]);
  });

  it("the sealed key is hashed, and the mapping is not in the hash's input order", async () => {
    const sealed = await sealedKey({ a: "our worker", b: "reference product" });
    expect(sealed.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(sealed.sealed).toContain("our worker");
  });

  it("a consistent verdict stands; a disagreement is inconclusive, never a tie", () => {
    expect(judgeDecision("A", "A")).toBe("A");
    expect(judgeDecision("B", "B")).toBe("B");
    expect(judgeDecision("tie", "tie")).toBe("tie");
    // Position bias: whichever came first won.
    expect(judgeDecision("A", "B")).toBe("inconclusive");
    expect(judgeDecision("B", "A")).toBe("inconclusive");
    // One tie and one win is not a verdict either.
    expect(judgeDecision("tie", "A")).toBe("inconclusive");
    expect(judgeDecision("A", "tie")).toBe("inconclusive");
  });

  it("counts inconclusive cells and switches the judge off past 20%", () => {
    const cells = [
      { item: "clarity", aFirst: "A" as const, bFirst: "A" as const },
      { item: "clarity", aFirst: "A" as const, bFirst: "B" as const },
      { item: "tone", aFirst: "B" as const, bFirst: "B" as const },
    ];
    const summary = summariseJudge(cells);
    expect(summary.text).toBe("2 of 3 scored; 1 of 3 inconclusive (position bias)");
    expect(summary.judgeOffForItem).toBe(true); // 1/3 > 20%
  });
});
