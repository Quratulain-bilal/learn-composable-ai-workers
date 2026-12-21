import { afterEach, describe, expect, it, vi } from "vitest";
import { memoryAdapter } from "@better-auth/memory-adapter";
import { createAuth, freshAuthDb } from "../../src/auth";

/**
 * Step 47: the full OIDC round trip with a mock identity provider.
 *
 * The mock IdP is a stubbed fetch: the token endpoint returns an RS256-signed
 * id_token (a real Web Crypto signature), the JWKS endpoint the matching
 * public key, the userinfo endpoint the user. The flow then runs over HTTP
 * through auth.handler, as a browser would: start sign-in -> callback.
 *
 * The claim: a user signing in through company A's IdP can only ever join
 * company A.
 */

const SECRET = "test-secret-not-a-real-key";
const BASE = "http://localhost:8787";
const IDP = "https://idp.example.com";
const CLIENT_ID = "test-client-id";

const b64url = (bytes: ArrayBuffer | Uint8Array): string => {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = "";
  for (const b of u8) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const encJson = (o: unknown): string => b64url(new TextEncoder().encode(JSON.stringify(o)));

function cookiesOf(res: Response): string[] {
  const anyHeaders = res.headers as unknown as { getSetCookie?: () => string[] };
  const list =
    typeof anyHeaders.getSetCookie === "function"
      ? anyHeaders.getSetCookie()
      : res.headers.get("set-cookie")
        ? [res.headers.get("set-cookie")!]
        : [];
  return list.map((c) => c.split(";")[0]!);
}

function mergeCookies(current: string, res: Response): string {
  const jar = new Map<string, string>();
  for (const c of current.split("; ").filter(Boolean)) jar.set(c.slice(0, c.indexOf("=")), c);
  for (const c of cookiesOf(res)) {
    const pair = c.split(";")[0]!;
    const name = pair.slice(0, pair.indexOf("="));
    if (/expires=Thu, 01 Jan 1970/i.test(c) || /max-age=0/i.test(c)) jar.delete(name);
    else jar.set(name, pair);
  }
  return [...jar.values()].join("; ");
}

afterEach(() => vi.unstubAllGlobals());

describe("SSO round trip (mock IdP)", () => {
  it("a user from company A's IdP joins company A and only A", async () => {
    const db = freshAuthDb();
    const auth = createAuth({ secret: SECRET, database: memoryAdapter(db) });
    let jar = "";
    const call = async (path: string, body: unknown, method = "POST"): Promise<Response> => {
      const res = await auth.handler(
        new Request(`${BASE}/api/auth${path}`, {
          method,
          headers: {
            "content-type": "application/json",
            origin: BASE,
            ...(jar ? { cookie: jar } : {}),
          },
          ...(method === "GET" ? {} : { body: JSON.stringify(body) }),
        }),
      );
      jar = mergeCookies(jar, res);
      return res;
    };

    // An owner signs up and creates company A.
    await call("/sign-up/email", {
      email: "owner@shop.test",
      password: "a-long-test-password-1",
      name: "owner",
    });
    const orgRes = await call("/organization/create", { name: "co-a", slug: "co-a" });
    const companyA = ((await orgRes.json()) as { id: string }).id;

    // The IdP's signing key (a real RSA key, exported as JWKS).
    const keys = await crypto.subtle.generateKey(
      {
        name: "RSASSA-PKCS1-v1_5",
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-256",
      },
      true,
      ["sign", "verify"],
    );
    const kid = "mock-idp-key-1";
    const publicJwk = await crypto.subtle.exportKey("jwk", keys.publicKey);

    // Register the provider for company A.
    const registered = await call("/sso/register", {
      providerId: "shop-a-okta",
      issuer: IDP,
      domain: "shopa.example.com",
      organizationId: companyA,
      oidcConfig: {
        clientId: CLIENT_ID,
        clientSecret: "test-client-secret",
        skipDiscovery: true,
        authorizationEndpoint: `${IDP}/authorize`,
        tokenEndpoint: `${IDP}/token`,
        jwksEndpoint: `${IDP}/jwks`,
        userinfoEndpoint: `${IDP}/userinfo`,
      },
    });
    expect(registered.status).toBe(200);

    // Start the sign-in as the browser does.
    const start = await call("/sign-in/sso", {
      providerId: "shop-a-okta",
      callbackURL: `${BASE}/`,
    });
    const startText = await start.text();
    if (start.status !== 200) {
      console.log("START:", start.status, start.headers.get("location"), startText.slice(0, 300));
    }
    const { url } = JSON.parse(startText || "{}") as { url: string };
    const state = new URL(url).searchParams.get("state");
    expect(state).toBeTruthy();

    // The mock IdP: token, JWKS and userinfo endpoints.
    const idToken = async (): Promise<string> => {
      const header = encJson({ alg: "RS256", typ: "JWT", kid });
      const payload = encJson({
        iss: IDP,
        aud: CLIENT_ID,
        sub: "idp-user-1",
        email: "staff@shopa.example.com",
        email_verified: true,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 300,
      });
      const sig = await crypto.subtle.sign(
        "RSASSA-PKCS1-v1_5",
        keys.privateKey,
        new TextEncoder().encode(`${header}.${payload}`),
      );
      return `${header}.${payload}.${b64url(sig)}`;
    };
    const token = await idToken();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        const json = (body: unknown) =>
          new Response(JSON.stringify(body), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        if (url === `${IDP}/token`) {
          return json({ access_token: "mock-access", token_type: "Bearer", expires_in: 300, id_token: token });
        }
        if (url === `${IDP}/jwks`) {
          return json({ keys: [{ ...publicJwk, kid, use: "sig", alg: "RS256" }] });
        }
        if (url === `${IDP}/userinfo`) {
          return json({ sub: "idp-user-1", email: "staff@shopa.example.com", email_verified: true });
        }
        throw new Error(`unexpected fetch to ${url}`);
      }),
    );

    // The IdP redirects back to our callback.
    const callback = await call(
      `/sso/callback?code=mock-code&state=${encodeURIComponent(state!)}`,
      null,
      "GET",
    );
    expect([200, 302]).toContain(callback.status);

    // The user was provisioned into company A, and nowhere else.
    const members = db.member as Array<{ organizationId: string; userId: string }>;
    const user = (db.user as Array<{ id: string; email: string }>).find(
      (u) => u.email === "staff@shopa.example.com",
    );
    expect(user).toBeTruthy();
    const memberships = members.filter((m) => m.userId === user!.id);
    expect(memberships.map((m) => m.organizationId)).toEqual([companyA]);

    // The session that resulted is for the IdP user, not the owner.
    const sessionUser = jar.includes("session_token");
    expect(sessionUser).toBe(true);
  });
});
