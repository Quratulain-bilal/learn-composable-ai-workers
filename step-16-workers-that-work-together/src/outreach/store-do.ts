import { DurableObject } from "cloudflare:workers";
import {
  OutreachBook,
  parseTracker,
  type OutreachBatch,
  type OutreachSnapshot,
} from "./index.ts";

/**
 * Outreach tracker Durable Object (step 41): one object (name "outreach")
 * holds the tracker state and the drafted batches, so the weekly cron, the
 * approval call and the send record all see the same thing across isolates.
 * The Git tracker seeds it (IDs only); contact details never come here.
 */
export class OutreachDO extends DurableObject<Record<string, never>> {
  private cache: OutreachBook | null = null;

  constructor(ctx: DurableObjectState, env: Record<string, never>) {
    super(ctx, env);
  }

  private async load(): Promise<OutreachBook> {
    if (this.cache) return this.cache;
    const snapshot = await this.ctx.storage.get<OutreachSnapshot>("snapshot");
    const book = new OutreachBook();
    if (snapshot) book.hydrate(snapshot);
    this.cache = book;
    return book;
  }

  private async save(book: OutreachBook): Promise<void> {
    await this.ctx.storage.put("snapshot", book.snapshot());
  }

  /** Load tracker rows (IDs only); existing touches/replies win. */
  async seedTracker(csv: string): Promise<{ ok: true; added: number } | { ok: false; error: string }> {
    const parsed = parseTracker(csv);
    if (!parsed.ok) return parsed;
    const book = await this.load();
    const added = book.seed(parsed.contacts);
    await this.save(book);
    return { ok: true, added };
  }

  /** The scheduled draft: one pending batch at a time. */
  async draft(today: string): Promise<OutreachBatch | null> {
    const book = await this.load();
    const batch = book.draft(today);
    if (batch) await this.save(book);
    return batch;
  }

  async latestBatch(): Promise<OutreachBatch | null> {
    return (await this.load()).latestBatch();
  }

  async approve(batchId: string): Promise<OutreachBatch | null> {
    const book = await this.load();
    const batch = book.approve(batchId);
    if (batch) await this.save(book);
    return batch;
  }

  async markSent(batchId: string, today: string): Promise<OutreachBatch | null> {
    const book = await this.load();
    const batch = book.markSent(batchId, today);
    if (batch) await this.save(book);
    return batch;
  }

  async markReplied(contactId: string): Promise<boolean> {
    const book = await this.load();
    const ok = book.markReplied(contactId);
    if (ok) await this.save(book);
    return ok;
  }
}

/** Worker-side proxy: every call goes to the one OutreachDO instance. */
export class OutreachClient {
  constructor(private readonly namespace: DurableObjectNamespace<OutreachDO>) {}

  private stub(): DurableObjectStub<OutreachDO> {
    return this.namespace.get(this.namespace.idFromName("outreach"));
  }

  seedTracker(csv: string) {
    return this.stub().seedTracker(csv);
  }
  draft(today: string) {
    return this.stub().draft(today);
  }
  latestBatch() {
    return this.stub().latestBatch();
  }
  approve(batchId: string) {
    return this.stub().approve(batchId);
  }
  markSent(batchId: string, today: string) {
    return this.stub().markSent(batchId, today);
  }
  markReplied(contactId: string) {
    return this.stub().markReplied(contactId);
  }
}
