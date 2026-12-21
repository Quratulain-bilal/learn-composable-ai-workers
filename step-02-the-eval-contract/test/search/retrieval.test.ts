import { describe, expect, it } from "vitest";
import casesRaw from "../../evals/retrieval.jsonl?raw";
import shopA from "../../evals/retrieval-docs/shop-a-policy.md?raw";
import shopB from "../../evals/retrieval-docs/shop-b-policy.md?raw";
import { TestEmbedder } from "../../src/search/embedder.js";
import { MemoryPassageStore } from "../../src/search/passages.js";
import { searchDocuments } from "../../src/search/search.js";

/**
 * The retrieval question set is the spec (step 32, book 19.16): a fixed list
 * of questions with the passage that should answer them, run on every change.
 * Code checks the answers, so no judge is needed. The build fails below the
 * targets.
 */

const TARGET_RECALL = 0.8; // of answerable questions
const TARGET_ABSTENTION = 0.8; // of questions the documents don't answer
const TARGET_LEAKS = 0; // another company's document cited for a cross-company question
const THRESHOLD = 0.35;

interface Case {
  id: string;
  company: string;
  question: string;
  expect: { document: string; line: number } | null;
  why: string;
}

const docText = (name: string) => (name === "shop-a-policy.md" ? shopA : shopB);
const cases: Case[] = casesRaw
  .split(/\r?\n/)
  .filter((l) => l.trim())
  .map((l) => JSON.parse(l) as Case);

const embedder = new TestEmbedder();
const store = new MemoryPassageStore();

const companyDocs: Record<string, { documentId: string; name: string }[]> = {
  "co-a": [{ documentId: "d-a", name: "shop-a-policy.md" }],
  "co-b": [{ documentId: "d-b", name: "shop-b-policy.md" }],
};

async function setup() {
  for (const [company, docs] of Object.entries(companyDocs)) {
    for (const d of docs) {
      await store.upsertDocument({
        orgId: company,
        documentId: d.documentId,
        name: d.name,
        text: docText(d.name),
        embedder,
      });
    }
  }
}

describe("retrieval question set (CI gate)", () => {
  it(`meets recall >= ${TARGET_RECALL}, abstention >= ${TARGET_ABSTENTION}, leaks = ${TARGET_LEAKS}`, async () => {
    await setup();
    const answerable = cases.filter((c) => c.expect !== null);
    const unanswerable = cases.filter((c) => c.expect === null);
    let found = 0;
    let abstained = 0;
    const leaks: string[] = [];
    const misses: string[] = [];

    for (const c of cases) {
      const answer = await searchDocuments({
        orgId: c.company,
        question: c.question,
        passages: store,
        embedder,
        threshold: THRESHOLD,
        limit: 3,
      });

      if (c.expect === null) {
        if (answer.kind === "abstain") abstained += 1;
        else {
          // cross-company: any cited document other than the company's own docs is a leak
          const own = companyDocs[c.company]?.map((d) => d.name) ?? [];
          const foreign = answer.hits.filter((h) => h.source === "customer" && !own.includes(h.document));
          if (foreign.length > 0) leaks.push(c.id);
          misses.push(c.id);
        }
      } else {
        const hit =
          answer.kind === "cited" &&
          answer.hits.some(
            (h) =>
              h.source === "customer" &&
              h.document === c.expect!.document &&
              h.startLine <= c.expect!.line &&
              c.expect!.line <= h.endLine,
          );
        if (hit) found += 1;
        else misses.push(c.id);
      }
    }

    const recall = found / answerable.length;
    const abstention = abstained / unanswerable.length;

    console.log(`recall ${found}/${answerable.length} = ${recall.toFixed(2)}`);
    console.log(`abstention ${abstained}/${unanswerable.length} = ${abstention.toFixed(2)}`);
    console.log(`leaks: ${leaks.length}`);
    console.log(`misses: ${misses.join(", ") || "(none)"}`);

    expect(leaks.length).toBe(TARGET_LEAKS);
    expect(recall).toBeGreaterThanOrEqual(TARGET_RECALL);
    expect(abstention).toBeGreaterThanOrEqual(TARGET_ABSTENTION);
  });
});






