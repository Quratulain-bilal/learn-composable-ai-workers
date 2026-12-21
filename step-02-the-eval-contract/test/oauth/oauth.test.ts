import { describe, expect, it } from "vitest";
import { env as bindings } from "cloudflare:test";
import worker from "../../src/index";

/**
 * Step 40/37 follow-up: OAuth 2.1 for the MCP connector (PKCE + DCR), so the
 * directories can accept the server. Full flow over HTTP, as a client would.
 * Runs against the real OAUTH_STORE Durable Object binding (vitest test config),
 * so a client registered in one request is found by the next - the bug a
 * memory store had in production.
 */

const env = {
  ALLOW_TEST_BEARER: "1",
  OAUTH_DEMO: "1",
  OAUTH_STORE: (bindings as Record<string, unknown>).OAUTH_STORE,
} as never;
const ctx = { waitUntil() {}, passThroughOnException() {} } as never;
const call = (path: string, init: RequestInit = {}) =>
  worker.fetch(new Request(`https://product.test${path}`, init), env, ctx);

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function pkce(): Promise<{ verifier: string; challenge: string }> {
  const verifier = "load-test-verifier-0123456789-abcdefghijklmnop";
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );
  return { verifier, challenge: b64url(new Uint8Array(digest)) };
}

const REDIRECT = "https://client.example/callback";

async function register(): Promise<string> {
  const res = await call("/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ client_name: "Test App", redirect_uris: [REDIRECT] }),
  });
  expect(res.status).toBe(201);
  const body = (await res.json()) as { client_id: string };
  expect(body.client_id).toBeTruthy();
  return body.client_id;
}

describe("OAuth for the MCP connector", () => {
  it("publishes the protected-resource and authorization-server metadata", async () => {
    const prm = await call("/.well-known/oauth-protected-resource");
    expect(prm.status).toBe(200);
    const prmJson = (await prm.json()) as {
      resource: string;
      authorization_servers: string[];
    };
    expect(prmJson.authorization_servers[0]).toContain("product.test");

    const asm = await call("/.well-known/oauth-authorization-server");
    expect(asm.status).toBe(200);
    const asmJson = (await asm.json()) as {
      authorization_endpoint: string;
      token_endpoint: string;
      registration_endpoint: string;
      code_challenge_methods_supported: string[];
    };
    expect(asmJson.authorization_endpoint).toContain("/authorize");
    expect(asmJson.token_endpoint).toContain("/token");
    expect(asmJson.registration_endpoint).toContain("/register");
    expect(asmJson.code_challenge_methods_supported).toContain("S256");
  });

  it("runs the whole PKCE flow and the token then works on /mcp", async () => {
    const clientId = await register();
    const { verifier, challenge } = await pkce();
    const params = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      redirect_uri: REDIRECT,
      code_challenge: challenge,
      code_challenge_method: "S256",
      state: "xyz",
      companyId: "co-demo-shop",
      userId: "slice-owner",
    });

    // The consent page is shown, not skipped.
    const consent = await call(`/authorize?${params.toString()}`);
    expect(consent.status).toBe(200);
    const html = await consent.text();
    expect(html).toContain("Allow");

    // The person allows it - posted back exactly as the browser would:
    // only the hidden fields the consent page rendered, the demo sign-in
    // fields it prefilled, plus the button.
    const form = new URLSearchParams();
    for (const m of html.matchAll(/<input type="hidden" name="([^"]+)" value="([^"]*)">/g)) {
      const name = m[1] ?? "";
      form.set(name, (m[2] ?? "").replace(/&quot;/g, '"'));
    }
    expect(form.get("response_type")).toBe("code");
    expect(form.get("code_challenge_method")).toBe("S256");
    form.set("companyId", "co-demo-shop");
    form.set("userId", "slice-owner");
    form.set("allow", "yes");
    const approve = await call("/authorize", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    expect(approve.status).toBe(302);
    const location = new URL(approve.headers.get("location") ?? "");
    expect(location.origin + location.pathname).toBe(REDIRECT);
    expect(location.searchParams.get("state")).toBe("xyz");
    const code = location.searchParams.get("code");
    expect(code).toBeTruthy();

    // The right verifier gets a token...
    const tok = await call("/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: code!,
        client_id: clientId,
        redirect_uri: REDIRECT,
        code_verifier: verifier,
      }).toString(),
    });
    expect(tok.status).toBe(200);
    const tokJson = (await tok.json()) as { access_token: string; token_type: string };
    expect(tokJson.token_type.toLowerCase()).toBe("bearer");

    // The code is single use.
    const again = await call("/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: code!,
        client_id: clientId,
        redirect_uri: REDIRECT,
        code_verifier: verifier,
      }).toString(),
    });
    expect(again.status).toBe(400);

    // A wrong verifier is refused (fresh code: a code is single-use).
    const params2 = new URLSearchParams({ ...Object.fromEntries(params), allow: "yes" });
    const approve2 = await call("/authorize", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: params2.toString(),
    });
    const code2 = new URL(approve2.headers.get("location") ?? "").searchParams.get("code")!;
    const bad = await call("/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: code2,
        client_id: clientId,
        redirect_uri: REDIRECT,
        code_verifier: "wrong-verifier-0123456789-aaaaaaaaaaaaaaaaaa",
      }).toString(),
    });
    expect(bad.status).toBe(400);

    // The access token works on the MCP server as that company.
    const mcp = await call("/mcp", {
      method: "POST",
      headers: {
        authorization: `Bearer ${tokJson.access_token}`,
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "get_close_status", arguments: { period: "2026-10" } },
      }),
    });
    const text = await mcp.text();
    expect(text).not.toContain("identity_missing");
    expect(text).toContain("Close for 2026-10");
  });

  it("a person who denies gets an error redirect, no code", async () => {
    const clientId = await register();
    const { challenge } = await pkce();
    const params = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      redirect_uri: REDIRECT,
      code_challenge: challenge,
      code_challenge_method: "S256",
      state: "s1",
      companyId: "co-demo-shop",
      userId: "slice-owner",
    });
    const deny = await call("/authorize", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ ...Object.fromEntries(params), allow: "no" }).toString(),
    });
    expect(deny.status).toBe(302);
    const location = new URL(deny.headers.get("location") ?? "");
    expect(location.searchParams.get("error")).toBe("access_denied");
    expect(location.searchParams.get("code")).toBeNull();
  });

  it("refuses a redirect_uri that was not registered", async () => {
    const clientId = await register();
    const { challenge } = await pkce();
    const res = await call(
      `/authorize?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent("https://evil.example/cb")}&code_challenge=${challenge}&code_challenge_method=S256`,
    );
    expect(res.status).toBe(400);
  });

  it("an unauthenticated /mcp says where to authenticate (401 + resource metadata)", async () => {
    const res = await call("/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
    });
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toContain("oauth-protected-resource");
  });
});
