/**
 * `search_documents` (step 32): search by meaning and by words, cite the
 * document and line, or abstain.
 *
 * When the expert's approved rule and the customer's own policy both answer
 * but disagree (one says it is allowed, the other says it is not), the worker
 * does not choose: it shows both and asks the reviewer.
 */

import type { Embedder } from "./embedder.js";
import { MemoryPassageStore } from "./passages.js";
import type { KnowledgeSearch } from "./knowledge.js";

export interface SearchHit {
  source: "customer" | "expert";
  document: string;
  version?: string;
  startLine: number;
  endLine: number;
  quote: string;
  score: number;
}

export interface SearchConflict {
  reason: string;
  expert: { document: string; version: string; quote: string };
  customer: { document: string; startLine: number; quote: string };
}

export type SearchAnswer =
  | { kind: "cited"; hits: SearchHit[]; needsReviewer?: SearchConflict }
  | { kind: "abstain"; message: string; offer: string };

const NEGATION = /\b(not|never|no|cannot|can't|isn't|aren't|don't|doesn't|refuse|ineligible)\b/i;

function polarity(text: string): "negative" | "positive" {
  return NEGATION.test(text) ? "negative" : "positive";
}

function shortQuote(text: string, max = 240): string {
  const oneLine = text.replace(/\s+/g, " ").trim();
  return oneLine.length <= max ? oneLine : oneLine.slice(0, max - 1) + "…";
}

export interface SearchInput {
  orgId: string;
  question: string;
  passages: MemoryPassageStore;
  knowledge?: KnowledgeSearch;
  embedder: Embedder;
  threshold?: number;
  limit?: number;
}

export async function searchDocuments(input: SearchInput): Promise<SearchAnswer> {
  const threshold = input.threshold ?? 0.3;
  const limit = input.limit ?? 3;

  const customerHits = await input.passages.search(input.orgId, input.question, input.embedder, limit);
  const expertHits = input.knowledge
    ? await input.knowledge.search(input.question, input.embedder, limit)
    : [];

  const hits: SearchHit[] = [
    ...expertHits
      .filter((h) => h.score >= threshold)
      .map((h) => ({
        source: "expert" as const,
        document: h.document,
        version: h.version,
        startLine: 1,
        endLine: 1,
        quote: shortQuote(h.text),
        score: h.score,
      })),
    ...customerHits
      .filter((h) => h.score >= threshold)
      .map((h) => ({
        source: "customer" as const,
        document: h.documentName,
        startLine: h.startLine,
        endLine: h.endLine,
        quote: shortQuote(h.text),
        score: h.score,
      })),
  ].sort((a, b) => b.score - a.score);

  if (hits.length === 0) {
    return {
      kind: "abstain",
      message: "The documents don't answer this.",
      offer: "I can ask your accountant or reviewer instead.",
    };
  }

  const customer = hits.find((h) => h.source === "customer");
  const expert = hits.find((h) => h.source === "expert");
  let needsReviewer: SearchConflict | undefined;
  if (customer && expert && polarity(customer.quote) !== polarity(expert.quote)) {
    needsReviewer = {
      reason: "The expert's rule and the customer's policy disagree; a person should decide.",
      expert: { document: expert.document, version: expert.version ?? "", quote: expert.quote },
      customer: { document: customer.document, startLine: customer.startLine, quote: customer.quote },
    };
  }

  return { kind: "cited", hits, ...(needsReviewer ? { needsReviewer } : {}) };
}
