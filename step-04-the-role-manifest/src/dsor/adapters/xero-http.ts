/**
 * The real Xero HTTP client (step 45): fetch against api.xero.com.
 * A 429 carries Xero's Retry-After; a network error or a timeout is
 * returned as timedOut, which the adapter treats as OUTCOME_UNKNOWN -
 * never as a failure, never retried blindly.
 *
 * The token is passed in per request and never logged.
 */

import type { XeroClient, XeroRequest, XeroResponse } from "./xero";

export const XERO_API_BASE = "https://api.xero.com";

export class FetchXeroClient implements XeroClient {
  readonly #base: string;
  readonly #timeoutMs: number;

  constructor(options: { baseUrl?: string; timeoutMs?: number } = {}) {
    this.#base = options.baseUrl ?? XERO_API_BASE;
    this.#timeoutMs = options.timeoutMs ?? 30_000;
  }

  async request(req: XeroRequest): Promise<XeroResponse> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.#timeoutMs);
    try {
      const res = await fetch(`${this.#base}${req.path}`, {
        method: req.method,
        headers: {
          authorization: `Bearer ${req.accessToken}`,
          "xero-tenant-id": req.tenantId,
          accept: "application/json",
          ...(req.body ? { "content-type": "application/json" } : {}),
          ...(req.idempotencyKey ? { "idempotency-key": req.idempotencyKey } : {}),
        },
        ...(req.body ? { body: JSON.stringify(req.body) } : {}),
        signal: controller.signal,
      });
      let body: unknown = null;
      try {
        body = await res.json();
      } catch {
        body = null;
      }
      const retryAfter = Number(res.headers.get("retry-after") ?? 0);
      return {
        status: res.status,
        body,
        ...(retryAfter > 0 ? { retryAfterSeconds: retryAfter } : {}),
      };
    } catch {
      // No answer: the request may have reached Xero. UNKNOWN, not failed.
      return { status: 0, body: null, timedOut: true };
    } finally {
      clearTimeout(timer);
    }
  }
}
