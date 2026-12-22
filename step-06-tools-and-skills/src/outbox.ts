/**
 * Outbox + accept-once consumer (step 19).
 *
 * The worker writes the event to the outbox before (or with) the side effect;
 * the consumer accepts each eventId at most once. A company mismatch with the
 * process id is refused (tenant isolation).
 */

export interface DomainEvent {
  eventId: string;
  processId: string;
  kind: string;
  companyId: string;
  body: Record<string, unknown>;
}

export interface EventStore {
  /** Returns true if this eventId was new; false if already accepted. */
  accept(event: DomainEvent): Promise<boolean>;
  count(): Promise<number>;
  has(eventId: string): Promise<boolean>;
}

export class MemoryEventStore implements EventStore {
  private readonly events = new Map<string, DomainEvent>();

  async accept(event: DomainEvent): Promise<boolean> {
    if (this.events.has(event.eventId)) return false;
    this.events.set(event.eventId, event);
    return true;
  }

  async count(): Promise<number> {
    return this.events.size;
  }

  async has(eventId: string): Promise<boolean> {
    return this.events.has(eventId);
  }

  /** Test helper: how many events belong to a company. */
  countFor(companyId: string): number {
    let n = 0;
    for (const e of this.events.values()) if (e.companyId === companyId) n += 1;
    return n;
  }
}

export interface SendResult {
  accepted: boolean;
  reason?: "duplicate" | "tenant_mismatch";
}

/**
 * Tenant check: the process id embeds the company (`company_<cid>_close_…` or
 * `company:<cid>:close:…`). An event whose companyId does not match the
 * process id is refused before it is stored.
 */
export function processBelongsToCompany(
  processId: string,
  companyId: string,
): boolean {
  if (processId.startsWith(`company:${companyId}:`)) return true;
  if (processId.startsWith(`company_${companyId}_`)) return true;
  return false;
}

export class Outbox {
  constructor(private readonly store: EventStore) {}

  async send(event: DomainEvent): Promise<SendResult> {
    if (!processBelongsToCompany(event.processId, event.companyId)) {
      return { accepted: false, reason: "tenant_mismatch" };
    }
    const fresh = await this.store.accept(event);
    if (!fresh) return { accepted: false, reason: "duplicate" };
    return { accepted: true };
  }
}

/** Consumer path: accept an already-shaped event exactly once. */
export async function acceptOnce(
  store: EventStore,
  event: DomainEvent,
): Promise<{ accepted: boolean; reason?: "duplicate" | "tenant_mismatch" }> {
  if (!processBelongsToCompany(event.processId, event.companyId)) {
    return { accepted: false, reason: "tenant_mismatch" };
  }
  const fresh = await store.accept(event);
  if (!fresh) return { accepted: false, reason: "duplicate" };
  return { accepted: true };
}
