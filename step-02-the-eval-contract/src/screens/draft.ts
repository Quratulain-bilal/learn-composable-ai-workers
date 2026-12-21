/**
 * Half-finished review drafts (step 22): one draft per verified person and
 * company. The key is built only from TenantContext â€” never from tool input.
 */

import type { ReviewItem, ReviewItemStatus } from "./model";

export interface DraftDecision {
  itemId: string;
  status: Extract<ReviewItemStatus, "accepted" | "corrected">;
  correctedValue?: string;
  /** Why the reviewer corrected it; required for a correction (step 45). */
  reason?: string;
}

export interface ReviewDraft {
  period: string;
  decisions: Record<string, DraftDecision>;
  updatedAt: string;
  /** Last submit idempotency key; a retry with the same key is a no-op. */
  submittedKey?: string;
  submittedAt?: string;
}

/** Durable Object / store key: org + user from the verified session only. */
export function draftStoreKey(companyId: string, userId: string): string {
  if (!companyId || !userId) {
    throw new Error("draftStoreKey requires a verified company and user");
  }
  return `org:${companyId}:user:${userId}`;
}

export interface DraftStore {
  get(key: string): Promise<ReviewDraft | null>;
  put(key: string, draft: ReviewDraft): Promise<void>;
  /** Used by deletion (step 30). */
  delete(key: string): Promise<void>;
}

/** In-memory store for tests and local until the DO binding is used. */
export class MemoryDraftStore implements DraftStore {
  private readonly rows = new Map<string, ReviewDraft>();

  async get(key: string): Promise<ReviewDraft | null> {
    const row = this.rows.get(key);
    return row ? structuredClone(row) : null;
  }

  async put(key: string, draft: ReviewDraft): Promise<void> {
    this.rows.set(key, structuredClone(draft));
  }

  async delete(key: string): Promise<void> {
    this.rows.delete(key);
  }
}

export function applyDecision(
  draft: ReviewDraft | null,
  period: string,
  decision: DraftDecision,
  now: string,
): ReviewDraft {
  const base: ReviewDraft =
    draft && draft.period === period
      ? draft
      : { period, decisions: {}, updatedAt: now };
  return {
    period,
    decisions: { ...base.decisions, [decision.itemId]: decision },
    updatedAt: now,
  };
}

/** Merge stored decisions onto the live review items (resume in any client). */
export function mergeDraftIntoItems(
  items: ReviewItem[],
  draft: ReviewDraft | null,
  period: string,
): ReviewItem[] {
  if (!draft || draft.period !== period) return items;
  return items.map((item) => {
    const d = draft.decisions[item.id];
    if (!d) return item;
    return {
      ...item,
      status: d.status,
      ...(d.correctedValue !== undefined
        ? { correctedValue: d.correctedValue }
        : {}),
    };
  });
}

