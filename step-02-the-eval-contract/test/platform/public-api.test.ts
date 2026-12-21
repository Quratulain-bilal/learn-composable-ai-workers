import { describe, expect, it } from "vitest";
import worker from "../../src/index";

/**
 * Step 29: the public API with company keys, against the real Worker fetch.
 * A key is scoped, and a revoked key is refused at once.
 */

const env = { ALLOW_TEST_BEARER: "1", WEBHOOK_SECRET: "test-secret" } as never;
const ctx = { waitUntil() {}, passThroughOnException() {} } as never;

const ownerBearer = btoa(JSON.stringify({ userId: "slice-owner", activeCompanyId: "co-demo-shop" }));

const call = (path: string, init: RequestInit = {}) =>
  worker.fetch(new Request(`https://product.test${path}`, init), env, ctx);

describe("public API with company keys", () => {
  it("an owner issues a key, the key reads, and scopes are enforced", async () => {
    const issued = await call("/api/v1/keys", {
      method: "POST",
      headers: { authorization: `Bearer ${ownerBearer}`, "content-type": "application/json" },
      body: JSON.stringify({ role: "viewer" }),
    });
    expect(issued.status).toBe(201);
    const { id, secret } = (await issued.json()) as { id: string; secret: string };
    expect(secret.startsWith("ld_")).toBe(true);

    // The key reads what its scope allows.
    const read = await call("/api/v1/transactions?month=2026-12", {
      headers: { authorization: `Bearer ${secret}` },
    });
    expect(read.status).toBe(200);

    // A viewer key may not write an expense.
    const write = await call("/api/v1/expenses", {
      method: "POST",
      headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    expect(write.status).toBe(403);
    expect(((await write.json()) as { error: string }).error).toMatch(/lacks scope/);

    // Revoke, then the same key is refused at once.
    const revoked = await call("/api/v1/keys", {
      method: "DELETE",
      headers: { authorization: `Bearer ${ownerBearer}`, "content-type": "application/json" },
      body: JSON.stringify({ id }),
    });
    expect(revoked.status).toBe(200);
    const after = await call("/api/v1/transactions?month=2026-12", {
      headers: { authorization: `Bearer ${secret}` },
    });
    expect(after.status).toBe(401);
  });

  it("an unknown key is refused", async () => {
    const res = await call("/api/v1/transactions?month=2026-12", {
      headers: { authorization: "Bearer ld_not_a_real_key" },
    });
    expect(res.status).toBe(401);
  });
});

describe("OpenAI apps directory verification (step 40)", () => {
  it("serves the exact challenge token as plain text", async () => {
    const withToken = { ...(env as object), OPENAI_APPS_CHALLENGE: "abc123" } as never;
    const res = await worker.fetch(
      new Request("https://product.test/.well-known/openai-apps-challenge"),
      withToken,
      ctx,
    );
    expect(await res.text()).toBe("abc123");
    expect(res.headers.get("content-type")).toContain("text/plain");
  });
});

describe("public legal pages (step 40)", () => {
  it("serves privacy, terms and support as HTML", async () => {
    for (const path of ["/privacy", "/terms", "/support"]) {
      const res = await call(path);
      expect(res.status, path).toBe(200);
      expect(res.headers.get("content-type")).toContain("text/html");
      expect((await res.text()).length).toBeGreaterThan(200);
    }
  });
});
