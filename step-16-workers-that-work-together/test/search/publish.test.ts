import { describe, expect, it } from "vitest";
import { ADMITTED_RULES } from "../../src/ksor/admitted.js";
import { KnowledgePassageStore, publishAdmittedKnowledge } from "../../src/search/knowledge.js";
import { TestEmbedder } from "../../src/search/embedder.js";

/**
 * The publish job (step 32): only documents ksor admitted reach the
 * read-only knowledge index, each cited with the ksor record version.
 */
describe("ksor publish job", () => {
  it("publishes exactly the admitted rules, with a version, and never a draft", async () => {
    const store = new KnowledgePassageStore();
    const version = "ksor-0.2";
    const docs = ADMITTED_RULES.map((r) => ({
      document: r.id,
      version,
      text: `${r.title}\n${r.description}\n${r.body}`,
    }));
    const published = await publishAdmittedKnowledge(store, docs, new TestEmbedder());
    expect(published).toBe(ADMITTED_RULES.length);
    expect(store.count()).toBe(ADMITTED_RULES.length);
    // A draft on disk that ksor did not admit (for example the index page) is not in the index.
    const results = await store.search("index of rules", new TestEmbedder(), 50);
    expect(results.every((r) => ADMITTED_RULES.some((a) => a.id === r.document))).toBe(true);
    expect(results.some((r) => r.document === "rules/index")).toBe(false);
    // Every result carries the version it came from.
    expect(results.every((r) => r.version === version)).toBe(true);
  });

  it("a tool cannot write the knowledge index", async () => {
    const store = new KnowledgePassageStore();
    await expect(
      (store as unknown as { publish: (t: symbol, d: [], e: TestEmbedder) => Promise<number> }).publish(Symbol("forged"), [], new TestEmbedder()),
    ).rejects.toThrow("read-only");
  });
});
