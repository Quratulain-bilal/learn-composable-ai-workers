import { describe, expect, it } from "vitest";
import { ApiKeyStore } from "../../src/platform/api-keys";
import { buildOpenApi } from "../../src/platform/openapi";
import { WebhookInbox, signWebhook, verifyWebhook } from "../../src/platform/webhooks";

describe("API keys", () => {
  it("stores only a hash, never the secret", async () => {
    const store = new ApiKeyStore();
    const { record, secret } = await store.issue("co-a", "owner");
    expect(secret.startsWith("ld_")).toBe(true);
    const stored = store.stored()[0]!;
    expect(JSON.stringify(stored)).not.toContain(secret);
    expect(stored.hash).toHaveLength(64);
    expect(record.companyId).toBe("co-a");
  });

  it("a key for company A never reads company B", async () => {
    const store = new ApiKeyStore();
    const a = await store.issue("co-a", "viewer");
    const b = await store.issue("co-b", "viewer");
    const fromA = await store.verify(a.secret);
    const fromB = await store.verify(b.secret);
    expect(fromA?.companyId).toBe("co-a");
    expect(fromB?.companyId).toBe("co-b");
    expect(fromA?.companyId).not.toBe(fromB?.companyId);
  });

  it("a revoked key is refused at once", async () => {
    const store = new ApiKeyStore();
    const { record, secret } = await store.issue("co-a", "owner");
    expect(await store.verify(secret)).not.toBeNull();
    store.revoke(record.id);
    expect(await store.verify(secret)).toBeNull();
  });

  it("scopes follow the role", async () => {
    const store = new ApiKeyStore();
    const viewer = await store.issue("co-a", "viewer");
    const owner = await store.issue("co-a", "owner");
    expect(store.hasScope(viewer.record, "write:close")).toBe(false);
    expect(store.hasScope(viewer.record, "read:transactions")).toBe(true);
    expect(store.hasScope(owner.record, "admin:keys")).toBe(true);
  });

  it("an unknown secret is refused", async () => {
    const store = new ApiKeyStore();
    expect(await store.verify("ld_nope")).toBeNull();
  });
});

describe("signed webhooks", () => {
  it("a real signature verifies and a tampered body does not", async () => {
    const secret = "whsec_test";
    const body = JSON.stringify({ event: "close.ready", period: "2026-12" });
    const sig = await signWebhook(secret, body);
    expect(await verifyWebhook(secret, body, sig)).toBe(true);
    expect(await verifyWebhook(secret, body + " ", sig)).toBe(false);
    expect(await verifyWebhook("other", body, sig)).toBe(false);
  });

  it("a retried delivery is acknowledged but not acted on twice", () => {
    const inbox = new WebhookInbox();
    expect(inbox.acceptOnce("delivery-1")).toBe(true);
    expect(inbox.acceptOnce("delivery-1")).toBe(false);
    expect(inbox.acceptOnce("delivery-2")).toBe(true);
  });
});

describe("OpenAPI from the tool layer", () => {
  it("describes the visible tools and hides the screen-only ones", () => {
    const api = buildOpenApi("https://example.workers.dev") as {
      paths: Record<string, unknown>;
    };
    expect(Object.keys(api.paths)).toContain("/api/v1/tools/list_transactions");
    expect(Object.keys(api.paths)).toContain("/api/v1/tools/ask_books");
    expect(Object.keys(api.paths)).not.toContain("/api/v1/tools/save_review_draft");
  });

  it("each path carries a JSON schema built from the tool input", () => {
    const api = buildOpenApi("https://x") as {
      paths: Record<string, { post: { requestBody: { content: { "application/json": { schema: unknown } } } } }>;
    };
    const schema = api.paths["/api/v1/tools/list_transactions"]!.post.requestBody.content[
      "application/json"
    ].schema;
    expect(schema).toMatchObject({ type: "object" });
  });
});
