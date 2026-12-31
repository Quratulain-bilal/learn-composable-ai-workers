/**
 * Documents, passages and the passage store (step 32).
 *
 * A passage is a short piece of a document: the unit that is embedded,
 * searched and cited. Every row carries `orgId`, and search filters by it
 * BEFORE scoring, so the closest passage in the whole store can never be
 * another company's.
 */

import { type Embedder, cosine, tokenize } from "./embedder.js";

export interface DocumentRecord {
  orgId: string;
  documentId: string;
  name: string;
  contentHash: string;
}

export interface StoredPassage {
  id: string;
  orgId: string;
  documentId: string;
  documentName: string;
  startLine: number;
  endLine: number;
  text: string;
  embedding: number[];
}

export interface ScoredPassage extends StoredPassage {
  score: number;
  wordScore: number;
}

/** Split a document into passages of whole lines, keeping line ranges. */
export function splitPassages(text: string, maxLines = 8): Array<{ startLine: number; endLine: number; text: string }> {
  const lines = text.split(/\r?\n/);
  const out: Array<{ startLine: number; endLine: number; text: string }> = [];
  let start = -1;
  const flush = (end: number) => {
    if (start < 0) return;
    const chunk = lines.slice(start - 1, end).join("\n").trim();
    if (chunk) out.push({ startLine: start, endLine: end, text: chunk });
    start = -1;
  };
  for (let i = 0; i < lines.length; i += 1) {
    const lineNo = i + 1;
    const blank = (lines[i] ?? "").trim() === "";
    if (!blank && start < 0) start = lineNo;
    if (start >= 0 && (blank || lineNo - start + 1 > maxLines)) flush(lineNo - 1);
  }
  flush(lines.length);
  return out;
}

export function contentHash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16);
}

/** Word overlap between the question and a passage (0..1). */
export function wordOverlap(question: string, passage: string): number {
  const q = new Set(tokenize(question));
  if (q.size === 0) return 0;
  const p = new Set(tokenize(passage));
  let hit = 0;
  for (const t of q) if (p.has(t)) hit += 1;
  return hit / q.size;
}

export class MemoryPassageStore {
  private readonly docs = new Map<string, DocumentRecord>();
  private rows: StoredPassage[] = [];
  private seq = 0;

  documentFor(orgId: string, documentId: string): DocumentRecord | null {
    return this.docs.get(`${orgId}:${documentId}`) ?? null;
  }

  /**
   * Ingest one document: split, embed, store. Idempotent - re-ingesting the
   * same text creates no duplicates.
   */
  async upsertDocument(input: {
    orgId: string;
    documentId: string;
    name: string;
    text: string;
    embedder: Embedder;
  }): Promise<{ passages: number; skipped: boolean }> {
    const key = `${input.orgId}:${input.documentId}`;
    const hash = contentHash(input.text);
    const existing = this.docs.get(key);
    if (existing && existing.contentHash === hash) return { passages: 0, skipped: true };

    const chunks = splitPassages(input.text);
    const vectors = await input.embedder.embed(chunks.map((c) => c.text));
    this.rows = this.rows.filter((r) => !(r.orgId === input.orgId && r.documentId === input.documentId));
    chunks.forEach((c, i) => {
      this.seq += 1;
      this.rows.push({
        id: `ps-${this.seq}`,
        orgId: input.orgId,
        documentId: input.documentId,
        documentName: input.name,
        startLine: c.startLine,
        endLine: c.endLine,
        text: c.text,
        embedding: vectors[i] ?? [],
      });
    });
    this.docs.set(key, { orgId: input.orgId, documentId: input.documentId, name: input.name, contentHash: hash });
    return { passages: chunks.length, skipped: false };
  }

  count(orgId?: string): number {
    return this.rows.filter((r) => orgId === undefined || r.orgId === orgId).length;
  }

  /** IDF over this company's passages: common words count little. */
  private idf(token: string, mine: StoredPassage[]): number {
    const df = mine.filter((r) => tokenize(r.text).includes(token)).length;
    return Math.log(1 + mine.length / (df || 1));
  }

  /** Tenant wall: filter by the signed-in company FIRST, then score. */
  async search(orgId: string, question: string, embedder: Embedder, limit = 5): Promise<ScoredPassage[]> {
    const [qvec] = await embedder.embed([question]);
    const mine = this.rows.filter((r) => r.orgId === orgId);
    const qTokens = [...new Set(tokenize(question))];
    const weights = qTokens.map((t) => [t, this.idf(t, mine)] as const);
    const total = weights.reduce((s, [, w]) => s + w, 0);
    return mine
      .map((r) => {
        const cos = cosine(qvec ?? [], r.embedding);
        const p = new Set(tokenize(r.text));
        let hit = 0;
        for (const [t, w] of weights) if (p.has(t)) hit += w;
        const word = total > 0 ? hit / total : 0;
        return { ...r, score: 0.6 * cos + 0.4 * word, wordScore: word };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }
}


