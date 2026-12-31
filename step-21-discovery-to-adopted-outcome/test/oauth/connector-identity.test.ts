import { describe, expect, it } from "vitest";
import { env as bindings } from "cloudflare:test";
import worker, { membershipStore } from "../../src/index";

/**
 * The connector's bearer path (step 21 follow-up): an OAuth access token
 * names the company, but the isolate that serves /mcp may never have seen
 * the web sign-in that created the membership - the isolate's memory store
 * only fills up from cookie sessions it handled itself. The role is
 * re-read from the auth store on every token use, so a fresh isolate
 * cannot answer `identity_missing` to a connector that holds a real token.
 *
 * Full flow over HTTP the way the connector runs it: sign-up, company,
 * consent, token, then tools/call with the memory deliberately emptied.
 */

const ctx = { waitUntil() {}, passThroughOnException() {} } as never;
const env = {
  BETTER_AUTH_SECRET: "test-secret-not-a-real-key",
  AUTH_STORE: (bindings as Record<string, unknown>).AUTH_STORE,
  OAUTH_STORE: (bindings as Record<string, unknown>).OAUTH_STORE,
} as never;
const call = (path: string, init: RequestInit = {}) =>
  worker.fetch(new Request(`https://product.test${path}`, init), env, ctx);

function cookies(res: Response): string[] {
  const anyHeaders = res.headers as unknown as { getSetCookie?: () => string[] };
  const list =
    typeof anyHeaders.getSetCookie === "function"
      ? anyHeaders.getSetCookie()
      : res.headers.get("set-cookie")
        ? [res.headers.get("set-cookie")!]
        : [];
  return list.map((c) => c.split(";")[0]!);
}

function cookieHeader(res: Response): string {
  return cookies(res).join("; ");
}

/** A browser stores every rotated cookie; tests must merge them by name. */
function mergeCookies(current: string, res: Response): string {
  const jar = new Map<string, string>();
  for (const c of current.split("; ").filter(Boolean)) {
    jar.set(c.slice(0, c.indexOf("=")), c);
  }
  for (const c of cookies(res)) {
    const pair = c.split(";")[0]!;
    const name = pair.slice(0, pair.indexOf("="));
    if (/expires=Thu, 01 Jan 1970/i.test(c) || /max-age=0/i.test(c)) jar.delete(name);
    else jar.set(name, pair);
  }
  return [...jar.values()].join("; ");
}

function json(path: string, body: unknown, cookie = "") {
  return call(path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://product.test",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function pkce(): Promise<{ verifier: string; challenge: string }> {
  const verifier = "connector-identity-verifier-0123456789-abcdefgh";
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );
  return { verifier, challenge: b64url(new Uint8Array(digest)) };
}

const REDIRECT = "https://client.example/callback";

describe("connector token identity (OAuth bearer on /mcp)", () => {
  it("re-reads membership from the auth store on every token use", async () => {
    // A real account and company, created the way the browser does it.
    const email = `connector${Date.now()}@example.test`;
    const up = await json("/api/auth/sign-up/email", {
      name: "Connector Owner",
      email,
      password: "correct-horse-battery",
    });
    expect(up.status).toBeLessThan(300);
    let cookie = cookieHeader(up);

    const created = await json(
      "/api/auth/organization/create",
      { name: "Connector Shop", slug: `connector-${Date.now().toString(36)}` },
      cookie,
    );
    expect(created.status).toBeLessThan(300);
    cookie = mergeCookies(cookie, created);
    const createdBody = (await created.json()) as { id?: string };
    const companyId = createdBody.id ?? "";
    expect(companyId).toBeTruthy();

    const active = await json(
      "/api/auth/organization/set-active",
      { organizationId: companyId },
      cookie,
    );
    expect(active.status).toBeLessThan(300);
    cookie = mergeCookies(cookie, active);
    const session = (await (
      await call("/api/auth/get-session", { headers: { cookie } })
    ).json()) as { user?: { id?: string } } | null;
    const userId = session?.user?.id ?? "";
    expect(userId).toBeTruthy();

    // The connector's OAuth dance, with the signed-in browser cookie.
    const reg = await call("/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ client_name: "Connector Test", redirect_uris: [REDIRECT] }),
    });
    expect(reg.status).toBe(201);
    const { client_id: clientId } = (await reg.json()) as { client_id: string };
    const { verifier, challenge } = await pkce();

    const consent = await call(
      `/authorize?response_type=code&client_id=${clientId}` +
        `&redirect_uri=${encodeURIComponent(REDIRECT)}` +
        `&code_challenge=${challenge}&code_challenge_method=S256&state=s1`,
      { headers: { cookie } },
    );
    expect(consent.status).toBe(200);
    const html = await consent.text();

    const form = new URLSearchParams();
    for (const m of html.matchAll(/<input type="hidden" name="([^"]+)" value="([^"]*)">/g)) {
      form.set(m[1]!, (m[2] ?? "").replace(/&quot;/g, '"'));
    }
    form.set("allow", "yes");
    const approve = await call("/authorize", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", cookie },
      body: form.toString(),
    });
    expect(approve.status).toBe(302);
    const code = new URL(approve.headers.get("location") ?? "").searchParams.get("code");
    expect(code).toBeTruthy();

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
    const { access_token } = (await tok.json()) as { access_token: string };

    // The web sign-in above was seen by "this isolate's" memory; a real
    // production isolate serving /mcp would never have seen it. Forget it
    // on purpose - only the auth store still knows the membership.
    membershipStore.remove(companyId, userId);

    const mcp = await call("/mcp", {
      method: "POST",
      headers: {
        authorization: `Bearer ${access_token}`,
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
    expect(mcp.status).toBe(200);
    const text = await mcp.text();
    expect(text).not.toContain("identity_missing");
    expect(text).not.toContain("No verified caller");
  }, 30_000);
});
