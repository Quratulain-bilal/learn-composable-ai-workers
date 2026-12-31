import { describe, expect, it } from "vitest";
import { memoryAdapter } from "@better-auth/memory-adapter";
import { createAuth, freshAuthDb } from "../../src/auth";

/**
 * Step 47: single sign-on per company. A provider is linked to one
 * organization, and a person who is not a member of a company cannot link
 * an identity provider to it. Over HTTP, the way a browser runs it.
 */

const SECRET = "test-secret-not-a-real-key";
const BASE = "http://localhost:8787";

const oidcConfig = {
  clientId: "test-client-id",
  clientSecret: "test-client-secret",
  authorizationEndpoint: "https://idp.example.com/authorize",
  tokenEndpoint: "https://idp.example.com/token",
  userinfoEndpoint: "https://idp.example.com/userinfo",
  jwksEndpoint: "https://idp.example.com/jwks",
};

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

async function setup() {
  const db = freshAuthDb();
  const auth = createAuth({ secret: SECRET, database: memoryAdapter(db) });
  const call = async (path: string, body: unknown, cookie = ""): Promise<Response> =>
    auth.handler(
      new Request(`${BASE}/api/auth${path}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: BASE,
          ...(cookie ? { cookie } : {}),
        },
        body: JSON.stringify(body),
      }),
    );
  let seq = 0;
  const signUp = async () => {
    seq += 1;
    const res = await call("/sign-up/email", {
      email: `owner-${seq}@shop.test`,
      password: "a-long-test-password-1",
      name: `owner ${seq}`,
    });
    return cookiesOf(res).join("; ");
  };
  const createOrg = async (cookie: string, slug: string): Promise<string> => {
    const res = await call("/organization/create", { name: slug, slug }, cookie);
    const body = (await res.json()) as { id: string };
    return body.id;
  };
  return { auth, db, call, signUp, createOrg };
}

describe("SSO per company", () => {
  it("links a provider to its company, and a non-member cannot link one to another company", async () => {
    const { auth, db, call, signUp, createOrg } = await setup();
    const owner = await signUp();
    const companyA = await createOrg(owner, "co-a");
    const companyB = await createOrg(owner, "co-b");
    // The same person is an owner of both here; remove them from B so B has
    // no member with this session.
    const members = db.member as Array<{ organizationId: string; userId: string }>;
    const bMembers = members.filter((m) => m.organizationId === companyB);
    for (const m of bMembers) members.splice(members.indexOf(m), 1);

    const register = (organizationId: string, providerId: string) =>
      call(
        "/sso/register",
        {
          providerId,
          issuer: "https://idp.example.com",
          domain: `${providerId}.example.com`,
          organizationId,
          oidcConfig: { ...oidcConfig, skipDiscovery: true },
        },
        owner,
      );

    const ok = await register(companyA, "shop-a-okta");
    expect(ok.status).toBe(200);
    const rows = db.ssoProvider as Array<{ providerId: string; organizationId?: string }>;
    expect(rows.find((r) => r.providerId === "shop-a-okta")?.organizationId).toBe(companyA);

    // Same person, no membership of company B: refused.
    const refused = await register(companyB, "shop-b-okta");
    expect(refused.status).toBeGreaterThanOrEqual(400);
    expect((db.ssoProvider as Array<{ providerId: string }>).some((r) => r.providerId === "shop-b-okta")).toBe(false);

    // A company's slug resolves only that company's provider: A starts a
    // sign-in at A's IdP; B, with no provider, cannot.
    const viaA = (await auth.api.signInSSO({
      body: { organizationSlug: "co-a", callbackURL: "http://localhost:8787/" },
    })) as { url?: string };
    expect(viaA.url).toContain("idp.example.com/authorize");
    await expect(
      auth.api.signInSSO({
        body: { organizationSlug: "co-b", callbackURL: "http://localhost:8787/" },
      }),
    ).rejects.toThrow();
  });
});
