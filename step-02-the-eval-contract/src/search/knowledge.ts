/**
 * The expert's approved knowledge, searched like customer documents (step 32).
 *
 * Only documents that `ksor build` admitted are published here, each with
 * its document id and version. The table is read-only for every tool: there
 * is no write method on `KnowledgeSearch`, and publishing needs a token that
 * stays inside this module.
 */

import { type Embedder, cosine, tokenize } from "./embedder.js";

export interface KnowledgeDocument {
  document: string;
  version: string;
  text: string;
}

export interface KnowledgePassage {
  id: string;
  document: string;
  version: string;
  text: string;
  embedding: number[];
}

export interface ScoredKnowledge extends KnowledgePassage {
  score: number;
}

/** What a tool may do: search only. */
export interface KnowledgeSearch {
  search(question: string, embedder: Embedder, limit?: number): Promise<ScoredKnowledge[]>;
}

const PUBLISH_TOKEN = Symbol("ksor-publish");

export class KnowledgePassageStore implements KnowledgeSearch {
  private rows: KnowledgePassage[] = [];
  private seq = 0;

  async search(question: string, embedder: Embedder, limit = 5): Promise<ScoredKnowledge[]> {
    const [qvec] = await embedder.embed([question]);
    const q = new Set(tokenize(question));
    return this.rows
      .map((r) => {
        const pts = new Set(tokenize(r.text));
        let hit = 0;
        for (const t of q) if (pts.has(t)) hit += 1;
        const word = q.size ? hit / q.size : 0;
        return { ...r, score: 0.7 * cosine(qvec ?? [], r.embedding) + 0.3 * word };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  count(): number {
    return this.rows.length;
  }

  /** Only the publish path (below) can call this, with the module token. */
  async publish(token: symbol, docs: KnowledgeDocument[], embedder: Embedder): Promise<number> {
    if (token !== PUBLISH_TOKEN) throw new Error("knowledge is read-only");
    const vectors = await embedder.embed(docs.map((d) => d.text));
    docs.forEach((d, i) => {
      this.seq += 1;
      this.rows.push({
        id: `kp-${this.seq}`,
        document: d.document,
        version: d.version,
        text: d.text,
        embedding: vectors[i] ?? [],
      });
    });
    return docs.length;
  }
}

/** Publish job: index only the documents ksor admitted, with their version. */
export async function publishAdmittedKnowledge(
  store: KnowledgePassageStore,
  docs: KnowledgeDocument[],
  embedder: Embedder,
): Promise<number> {
  return store.publish(PUBLISH_TOKEN, docs, embedder);
}
