import { describe, expect, it } from "vitest";
import worker from "../../src/index";

/**
 * Fail closed: without BETTER_AUTH_SECRET no route issues a session cookie
 * (step 24). Its own file: `ensureAuth` caches the refusal per module, so
 * this must not share a file with tests that do configure a secret.
 */

const ctx = { waitUntil() {}, passThroughOnException() {} } as never;

describe("sign-in not configured", () => {
  it("the auth routes refuse with 503", async () => {
    const res = await worker.fetch(
      new Request("https://product.test/api/auth/get-session"),
      {} as never,
      ctx,
    );
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error?: string };
    expect(body.error).toContain("not configured");
  });
});
