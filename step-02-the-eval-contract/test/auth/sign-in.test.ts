import { describe, expect, it } from "vitest";
import { env as bindings } from "cloudflare:test";
import worker from "../../src/index";
import { activeRole, createAuth } from "../../src/auth";

/**
 * The customer door's web sign-in (steps 20/26): Better Auth mounted at
 * /api/auth, a session cookie, and the company re-checked on every request.
 * Full flow over HTTP, the way a browser would run it.
 *
 * Runs with the memory adapter (the honest stand-in until the Better Auth
 * tables land in Neon) and a test-only secret from the test env — never a
 * real key. Module state: the no-secret refusal is last on purpose.
 */

const ctx = { waitUntil() {}, passThroughOnException() {} } as never;
const SECRET = "test-secret-not-a-real-key";
const env = {
  BETTER_AUTH_SECRET: SECRET,
  AUTH_STORE: (bindings as Record<string, unknown>).AUTH_STORE,
} as never;
const call = (path: string, init: RequestInit = {}) =>
  worker.fetch(new Request(`https://product.test${path}`, init), env, ctx);

function cookies(res: Response): string[] {
  const out: string[] = [];
  const anyHeaders = res.headers as unknown as { getSetCookie?: () => string[] };
  const list =
    typeof anyHeaders.getSetCookie === "function"
      ? anyHeaders.getSetCookie()
      : res.headers.get("set-cookie")
        ? [res.headers.get("set-cookie")!]
        : [];
  for (const c of list) out.push(c.split(";")[0]!);
  return out;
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

function json(path: string, body: unknown, cookie = "", method = "POST") {
  return call(path, {
    method,
    headers: {
      "content-type": "application/json",
      // Better Auth refuses state-changing requests without an Origin
      // (CSRF); a browser sends it on every fetch POST.
      origin: "https://product.test",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

let userCookie = "";
let companyId = "";

describe("web sign-in (Better Auth)", () => {
  it("the root redirects to /sign-in and the page is served", async () => {
    const root = await call("/", { redirect: "manual" });
    expect(root.status).toBe(302);
    expect(root.headers.get("location")).toBe("https://product.test/sign-in");

    const page = await call("/sign-in");
    expect(page.status).toBe(200);
    expect(page.headers.get("content-type")).toContain("text/html");
    expect(await page.text()).toContain("Ledger Desk");
  });

  it("creates an account, a company, and activates it", async () => {
    const email = `owner${Date.now()}@example.test`;
    const up = await json("/api/auth/sign-up/email", {
      name: "Test Owner",
      email,
      password: "correct-horse-battery",
    });
    expect(up.status, JSON.stringify(await up.clone().json().catch(() => null))).toBeLessThan(300);
    userCookie = cookieHeader(up);
    expect(userCookie).toContain("session");

    const created = await json(
      "/api/auth/organization/create",
      { name: "Signin Test Shop", slug: `signin-test-${Date.now().toString(36)}` },
      userCookie,
    );
    userCookie = mergeCookies(userCookie, created);
    expect(created.status, JSON.stringify(await created.clone().json().catch(() => null))).toBeLessThan(300);
    const body = (await created.json()) as Record<string, unknown>;
    const org = (body && ((body as { id?: string }).id
      ? body
      : ((body as { organization?: { id: string } }).organization ?? body))) as { id?: string };
    companyId = org.id ?? "";
    expect(companyId).toBeTruthy();

    const active = await json(
      "/api/auth/organization/set-active",
      { organizationId: companyId },
      userCookie,
    );
    userCookie = mergeCookies(userCookie, active);
    expect(active.status, JSON.stringify(await active.clone().json().catch(() => null))).toBeLessThan(300);
  });

  it("the session cookie opens the API, with the owner's role", async () => {
    const session = await call("/api/auth/get-session", {
      headers: { cookie: userCookie },
    });
    expect(session.status).toBe(200);
    const body = (await session.json()) as {
      user?: { email?: string };
      session?: { activeOrganizationId?: string };
    } | null;
    expect(body?.user?.email).toBeTruthy();
    expect(body?.session?.activeOrganizationId).toBe(companyId);

    // No cookie: refused (the door as it behaved before sign-in existed).
    const anon = await json("/api/v1/phone/link", { phoneE164: "+923001112233" });
    expect(anon.status).toBe(401);

    // With the cookie: the session and the company membership both check out
    // (400 would mean the body check ran; 200 means an owner may link).
    const linked = await json(
      "/api/v1/phone/link",
      { phoneE164: "+923001112244" },
      userCookie,
    );
    expect(linked.status, JSON.stringify(await linked.clone().json().catch(() => null))).toBe(200);
  });

  it("refuses a wrong password and an unknown session", async () => {
    const wrong = await json("/api/auth/sign-in/email", {
      email: "nobody@example.test",
      password: "not-the-password",
    });
    expect(wrong.status).toBeGreaterThanOrEqual(400);

    const noSession = await call("/api/auth/get-session");
    const body = (await noSession.json().catch(() => null)) as unknown;
    expect(body === null || body === undefined || (body as { user?: unknown }).user == null).toBe(true);
  });

  it("signs out: a fresh request without the cookie is refused", async () => {
    const out = await json("/api/auth/sign-out", {}, userCookie);
    expect(out.status).toBeLessThan(300);

    const session = await call("/api/auth/get-session");
    const body = (await session.json().catch(() => null)) as { user?: unknown } | null;
    expect(body?.user == null).toBe(true);

    const after = await json("/api/v1/phone/link", { phoneE164: "+923001112255" });
    expect(after.status).toBe(401);
  });

  it("a membership check against an unknown company fails closed", async () => {
    const auth = createAuth({ secret: SECRET, baseURL: "https://product.test" });
    const headers = new Headers({ cookie: userCookie });
    expect(await activeRole(auth, headers, "org_does_not_exist")).toBeNull();
  });
});
