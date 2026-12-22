import { DurableObject } from "cloudflare:workers";
import {
  type DraftStore,
  type ReviewDraft,
  draftStoreKey,
} from "./draft";

/**
 * One draft per verified person: Durable Object id is
 * `org:<companyId>:user:<userId>` from the session-resolved context only.
 * Another person (or another company) gets a different object and cannot
 * reach this one.
 */
export class ReviewDraftDO extends DurableObject<Record<string, never>> implements DraftStore {
  constructor(ctx: DurableObjectState, env: Record<string, never>) {
    super(ctx, env);
  }

  /** Id from verified ids â€” callers must not pass tool-input ids. */
  static idFor(companyId: string, userId: string): string {
    return draftStoreKey(companyId, userId);
  }

  async get(_key: string): Promise<ReviewDraft | null> {
    // The DO identity IS the key; the argument is ignored so a forged
    // key cannot read another person's storage.
    return (await this.ctx.storage.get<ReviewDraft>("draft")) ?? null;
  }

  async put(_key: string, draft: ReviewDraft): Promise<void> {
    await this.ctx.storage.put("draft", draft);
  }

  async delete(_key: string): Promise<void> {
    await this.ctx.storage.delete("draft");
  }
}

