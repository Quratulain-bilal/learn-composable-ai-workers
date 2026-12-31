/**
 * Step 45 integration: the month-ready webhook, on the step 29 public API.
 *
 * When a close is delivered, every active subscriber of THAT company gets a
 * signed `month.ready` event. Rules:
 * - Subscribers are looked up by the event's company only: never another
 *   company's URL or secret.
 * - Every delivery has one ID (`month.ready:<company>:<period>:<subscriber>`)
 *   and is acted on once: a retry after success sends nothing again.
 * - The body is signed (HMAC-SHA256, `sha256=...`) so the receiver can verify
 *   it, and the delivery ID rides in the headers.
 * - A failed send stays pending for a later retry, with a bounded number of
 *   attempts; after that it is reported failed for a person, never silently
 *   dropped.
 */

import { signWebhook } from "./webhooks";

export interface MonthReadyEvent {
  companyId: string;
  period: string;
  matterId: string;
  at: string;
}

export interface WebhookSubscriber {
  id: string;
  companyId: string;
  url: string;
  secret: string;
  active: boolean;
}

export interface SubscriberStore {
  list(companyId: string): Promise<WebhookSubscriber[]>;
}

export class MemorySubscriberStore implements SubscriberStore {
  readonly #rows: WebhookSubscriber[] = [];
  add(row: Omit<WebhookSubscriber, "active"> & { active?: boolean }): WebhookSubscriber {
    const full: WebhookSubscriber = { active: true, ...row };
    this.#rows.push(full);
    return full;
  }
  async list(companyId: string): Promise<WebhookSubscriber[]> {
    return this.#rows.filter((r) => r.companyId === companyId && r.active);
  }
}

export interface DeliveryAttempt {
  deliveryId: string;
  subscriberId: string;
  companyId: string;
  status: "delivered" | "pending" | "failed";
  attempts: number;
  lastStatus?: number;
  error?: string;
}

export interface DeliveryStore {
  get(deliveryId: string): Promise<DeliveryAttempt | null>;
  put(row: DeliveryAttempt): Promise<void>;
}

export class MemoryDeliveryStore implements DeliveryStore {
  readonly #byId = new Map<string, DeliveryAttempt>();
  async get(deliveryId: string): Promise<DeliveryAttempt | null> {
    return this.#byId.get(deliveryId) ?? null;
  }
  async put(row: DeliveryAttempt): Promise<void> {
    this.#byId.set(row.deliveryId, row);
  }
}

export interface Transport {
  send(
    url: string,
    body: string,
    headers: Record<string, string>,
  ): Promise<{ status: number }>;
}

export interface MonthReadyDeps {
  subscribers: SubscriberStore;
  deliveries: DeliveryStore;
  transport: Transport;
  maxAttempts?: number;
}

export const deliveryIdFor = (event: MonthReadyEvent, subscriberId: string): string =>
  `month.ready:${event.companyId}:${event.period}:${subscriberId}`;

export async function emitMonthReady(
  deps: MonthReadyDeps,
  event: MonthReadyEvent,
): Promise<DeliveryAttempt[]> {
  const maxAttempts = deps.maxAttempts ?? 5;
  const subscribers = await deps.subscribers.list(event.companyId);
  const results: DeliveryAttempt[] = [];

  for (const sub of subscribers) {
    const deliveryId = deliveryIdFor(event, sub.id);
    const prior = await deps.deliveries.get(deliveryId);
    if (prior && prior.status === "delivered") {
      results.push(prior);
      continue;
    }
    if (prior && prior.status === "failed") {
      results.push(prior);
      continue;
    }
    const attempts = (prior?.attempts ?? 0) + 1;
    const body = JSON.stringify({
      id: deliveryId,
      event: "month.ready",
      companyId: event.companyId,
      period: event.period,
      matterId: event.matterId,
      at: event.at,
    });
    const signature = await signWebhook(sub.secret, body);
    let row: DeliveryAttempt;
    try {
      const res = await deps.transport.send(sub.url, body, {
        "content-type": "application/json",
        "x-ledgerdesk-event": "month.ready",
        "x-ledgerdesk-delivery": deliveryId,
        "x-ledgerdesk-signature": signature,
      });
      const ok = res.status >= 200 && res.status < 300;
      row = {
        deliveryId,
        subscriberId: sub.id,
        companyId: event.companyId,
        status: ok ? "delivered" : attempts >= maxAttempts ? "failed" : "pending",
        attempts,
        lastStatus: res.status,
      };
    } catch (error) {
      row = {
        deliveryId,
        subscriberId: sub.id,
        companyId: event.companyId,
        status: attempts >= maxAttempts ? "failed" : "pending",
        attempts,
        error: error instanceof Error ? error.message : String(error),
      };
    }
    await deps.deliveries.put(row);
    results.push(row);
  }
  return results;
}
