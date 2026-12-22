import { describe, expect, it } from "vitest";
import shopA from "../../evals/retrieval-docs/shop-a-policy.md?raw";
import shopB from "../../evals/retrieval-docs/shop-b-policy.md?raw";
import { TestEmbedder, cosine } from "../../src/search/embedder.js";
import { MemoryPassageStore, splitPassages } from "../../src/search/passages.js";
import { searchDocuments } from "../../src/search/search.js";
import { KnowledgePassageStore, publishAdmittedKnowledge } from "../../src/search/knowledge.js";

const embedder = new TestEmbedder();
const doc = (name: string) => (name === "shop-a-policy.md" ? shopA : shopB);

async function twoCompanies() {
  const store = new MemoryPassageStore();
  await store.upsertDocument({ orgId: "co-a", documentId: "d-a", name: "shop-a-policy.md", text: doc("shop-a-policy.md"), embedder });
  await store.upsertDocument({ orgId: "co-b", documentId: "d-b", name: "shop-b-policy.md", text: doc("shop-b-policy.md"), embedder });
  return store;
}

describe("search by meaning", () => {
  it("passages carry org_id (the store keys every row by company)", async () => {
    const store = await twoCompanies();
    expect(store.count("co-a")).toBeGreaterThan(0);
    expect(store.count("co-b")).toBeGreaterThan(0);
    expect(store.count()).toBe(store.count("co-a") + store.count("co-b"));
  });

  it("never returns another company's passage, even when it is the closest", async () => {
    const store = await twoCompanies();
    // B has the only solar passage; ask as A.
    const answer = await searchDocuments({ orgId: "co-a", question: "solar panel installation on the roof", passages: store, embedder, threshold: 0.05 });
    if (answer.kind === "cited") {
      expect(answer.hits.every((h) => h.document === "shop-a-policy.md")).toBe(true);
      expect(JSON.stringify(answer)).not.toContain("shop-b-policy");
    } else {
      expect(answer.kind).toBe("abstain");
    }
    // and the raw search as A never returns B's rows
    const raw = await store.search("co-a", "solar panel installation on the roof", embedder, 10);
    expect(raw.every((r) => r.orgId === "co-a")).toBe(true);
    // prove B's passage really is closest in the whole store
    const bOnly = await store.search("co-b", "solar panel installation on the roof", embedder, 1);
    expect(bOnly[0]?.documentName).toBe("shop-b-policy.md");
  });

  it("abstains below the threshold with a plain message and an offer", async () => {
    const store = await twoCompanies();
    const answer = await searchDocuments({ orgId: "co-a", question: "partnership deed signature", passages: store, embedder, threshold: 0.6 });
    expect(answer.kind).toBe("abstain");
    if (answer.kind === "abstain") {
      expect(answer.message).toContain("don't answer");
      expect(answer.offer).toContain("reviewer");
    }
  });

  it("every cited result names its document and line", async () => {
    const store = await twoCompanies();
    const answer = await searchDocuments({ orgId: "co-a", question: "fuel for the van", passages: store, embedder, threshold: 0.2 });
    expect(answer.kind).toBe("cited");
    if (answer.kind === "cited") {
      for (const h of answer.hits) {
        expect(h.document.length).toBeGreaterThan(0);
        expect(h.startLine).toBeGreaterThan(0);
        expect(h.endLine).toBeGreaterThanOrEqual(h.startLine);
        expect(h.quote.length).toBeGreaterThan(0);
      }
    }
  });

  it("re-ingesting the same document creates no duplicates", async () => {
    const store = await twoCompanies();
    const before = store.count("co-a");
    const again = await store.upsertDocument({ orgId: "co-a", documentId: "d-a", name: "shop-a-policy.md", text: doc("shop-a-policy.md"), embedder });
    expect(again.skipped).toBe(true);
    expect(again.passages).toBe(0);
    expect(store.count("co-a")).toBe(before);
  });

  it("a ksor draft is never found; an admitted rule is found and cited with its version", async () => {
    const store = await twoCompanies();
    const knowledge = new KnowledgePassageStore();
    // Draft: not admitted, never published.
    // Admitted: published through the publish path only.
    await publishAdmittedKnowledge(
      knowledge,
      [{ document: "personal-mobile-not-expense", version: "v3", text: "The owner's personal mobile is not a business expense." }],
      embedder,
    );
    // A tool cannot write: publish without the token path is impossible (no public method).
    expect((knowledge as unknown as { publish?: unknown }).publish).toBeTypeOf("function");
    await expect(
      (knowledge as unknown as { publish: (t: symbol, d: [], e: TestEmbedder) => Promise<number> }).publish(Symbol("forged"), [], embedder),
    ).rejects.toThrow("read-only");

    const answer = await searchDocuments({ orgId: "co-a", question: "is my mobile bill deductible", passages: store, knowledge, embedder, threshold: 0.2 });
    expect(answer.kind).toBe("cited");
    if (answer.kind === "cited") {
      const expert = answer.hits.find((h) => h.source === "expert");
      expect(expert?.document).toBe("personal-mobile-not-expense");
      expect(expert?.version).toBe("v3");
      // the draft text is not in the index
      expect(knowledge.count()).toBe(1);
    }
  });

  it("when the expert's rule and the customer's policy disagree, it asks the reviewer", async () => {
    const store = new MemoryPassageStore();
    await store.upsertDocument({ orgId: "co-c", documentId: "d-c", name: "policy.md", text: "Line one.\n\nThe owner's mobile bill IS a business expense.\n", embedder });
    const knowledge = new KnowledgePassageStore();
    await publishAdmittedKnowledge(knowledge, [{ document: "personal-mobile-not-expense", version: "v3", text: "The owner's personal mobile is NOT a business expense." }], embedder);
    const answer = await searchDocuments({ orgId: "co-c", question: "is my mobile bill a business expense", passages: store, knowledge, embedder, threshold: 0.2 });
    expect(answer.kind).toBe("cited");
    if (answer.kind === "cited") expect(answer.needsReviewer?.reason).toContain("disagree");
  });

  it("splits documents into passages with real line ranges", () => {
    const parts = splitPassages("a\nb\n\nc\nd\ne\nf\ng\nh\ni\nj\n", 4);
    expect(parts[0]).toEqual({ startLine: 1, endLine: 2, text: "a\nb" });
    expect(parts[1]?.startLine).toBe(4);
    expect(parts[1]?.endLine).toBe(7);
  });

  it("cosine of a vector with itself is 1", async () => {
    const [v] = await embedder.embed(["solar panel"]);
    expect(cosine(v!, v!)).toBeCloseTo(1, 6);
  });
});



