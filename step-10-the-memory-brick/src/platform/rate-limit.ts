/**
 * A simple fixed-window rate limiter per API key, so one key cannot flood
 * the public API. Time is passed in, so it is easy to test.
 */

export interface LimitResult {
  allowed: boolean;
  remaining: number;
  /** Seconds until the window resets, 0 when allowed. */
  retryAfter: number;
}

export class FixedWindowLimiter {
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly windows = new Map<string, { start: number; count: number }>();

  constructor(limit: number, windowMs: number) {
    this.limit = limit;
    this.windowMs = windowMs;
  }

  check(keyId: string, now: number): LimitResult {
    const current = this.windows.get(keyId);
    if (!current || now - current.start >= this.windowMs) {
      this.windows.set(keyId, { start: now, count: 1 });
      return { allowed: true, remaining: this.limit - 1, retryAfter: 0 };
    }
    if (current.count >= this.limit) {
      const retryAfter = Math.ceil((current.start + this.windowMs - now) / 1000);
      return { allowed: false, remaining: 0, retryAfter };
    }
    current.count += 1;
    return { allowed: true, remaining: this.limit - current.count, retryAfter: 0 };
  }
}
