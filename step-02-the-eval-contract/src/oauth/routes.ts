/**
 * The OAuth HTTP endpoints for the MCP connector: discovery metadata, dynamic
 * client registration, the consent page, and the token endpoint (PKCE S256).
 * Payment and identity stay outside the model: the person consents in the
 * browser; the token is bound to one company and user.
 */

import type { OAuthStore } from "./index.ts";

export interface OAuthEnv {
  OAUTH_DEMO?: string;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function html(body: string, status = 200): Response {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Ledger Desk sign-in</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:28rem;margin:3rem auto;padding:0 1rem}label{display:block;margin:.5rem 0 .2rem}input{width:100%;box-sizing:border-box;padding:.5rem}button{font:inherit;margin-top:1rem;padding:.6rem 1.2rem;min-height:2.5rem}button:focus-visible,input:focus-visible{outline:3px solid #4c6ef5;outline-offset:2px}</style></head><body>${body}</body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } },
  );
}

function origin(request: Request): string {
  return new URL(request.url).origin;
}

/** RFC 9728: where a client finds the authorization server. */
export function protectedResourceMetadata(request: Request): Response {
  const o = origin(request);
  return json({
    resource: `${o}/mcp`,
    authorization_servers: [o],
    scopes_supported: ["ledger.read", "ledger.work"],
    bearer_methods_supported: ["header"],
    resource_documentation: o,
  });
}

/** RFC 8414: what the authorization server supports. */
export function authorizationServerMetadata(request: Request): Response {
  const o = origin(request);
  return json({
    issuer: o,
    authorization_endpoint: `${o}/authorize`,
    token_endpoint: `${o}/token`,
    registration_endpoint: `${o}/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
  });
}

/** Dynamic client registration (RFC 7591), the subset MCP clients need. */
export async function handleRegister(
  request: Request,
  store: OAuthStore,
): Promise<Response> {
  let body: { client_name?: unknown; redirect_uris?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return json(
      { error: "invalid_client_metadata", error_description: "A JSON body is required." },
      400,
    );
  }
  const uris = Array.isArray(body.redirect_uris)
    ? body.redirect_uris.filter((u): u is string => typeof u === "string")
    : [];
  if (uris.length === 0) {
    return json({ error: "invalid_redirect_uri" }, 400);
  }
  for (const u of uris) {
    let parsed: URL;
    try {
      parsed = new URL(u);
    } catch {
      return json({ error: "invalid_redirect_uri" }, 400);
    }
    const localHttp =
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1");
    if (parsed.protocol !== "https:" && !localHttp) {
      return json({ error: "invalid_redirect_uri" }, 400);
    }
  }
  const client = await store.registerClient({
    ...(typeof body.client_name === "string" ? { clientName: body.client_name } : {}),
    redirectUris: uris,
  });
  return json(
    {
      client_id: client.clientId,
      ...(client.clientName ? { client_name: client.clientName } : {}),
      redirect_uris: client.redirectUris,
      token_endpoint_auth_method: "none",
    },
    201,
  );
}

interface AuthorizeParams {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  state: string;
  companyId: string;
  userId: string;
}

function parseAuthorize(
  sp: URLSearchParams,
): { ok: true; p: AuthorizeParams } | { ok: false; error: string } {
  if ((sp.get("response_type") ?? "") !== "code") {
    return { ok: false, error: "unsupported_response_type" };
  }
  const codeChallenge = sp.get("code_challenge") ?? "";
  if (!codeChallenge || sp.get("code_challenge_method") !== "S256") {
    return { ok: false, error: "PKCE with S256 is required" };
  }
  return {
    ok: true,
    p: {
      clientId: sp.get("client_id") ?? "",
      redirectUri: sp.get("redirect_uri") ?? "",
      codeChallenge,
      state: sp.get("state") ?? "",
      companyId: sp.get("companyId") ?? "",
      userId: sp.get("userId") ?? "",
    },
  };
}

function hidden(sp: URLSearchParams): string {
  return [
    "response_type",
    "client_id",
    "redirect_uri",
    "code_challenge",
    "code_challenge_method",
    "state",
  ]
    .map(
      (k) =>
        `<input type="hidden" name="${k}" value="${(sp.get(k) ?? "").replace(/"/g, "&quot;")}">`,
    )
    .join("");
}

/**
 * GET shows the consent page; POST records the person's answer and redirects.
 * `verifyIdentity` is the tenant check (does this person belong to this
 * company?) - it comes from the worker's membership store.
 */
export async function handleAuthorize(
  request: Request,
  store: OAuthStore,
  env: OAuthEnv,
  verifyIdentity: (companyId: string, userId: string) => Promise<boolean>,
): Promise<Response> {
  const url = new URL(request.url);
  const sp =
    request.method === "POST"
      ? new URLSearchParams(await request.text())
      : url.searchParams;
  const parsed = parseAuthorize(sp);
  if (!parsed.ok) return html(`<h1>Sign-in failed</h1><p>${parsed.error}</p>`, 400);
  const client = await store.getClient(parsed.p.clientId);
  if (!client) return html("<h1>Unknown app</h1>", 400);
  // Never redirect to an unregistered address (open redirect).
  if (!client.redirectUris.includes(parsed.p.redirectUri)) {
    return html("<h1>This app is not registered for that redirect address.</h1>", 400);
  }

  if (request.method === "GET") {
    const demo = env.OAUTH_DEMO === "1";
    return html(`
<h1>Ledger Desk</h1>
<p><strong>${client.clientName ?? client.clientId.slice(0, 12)}</strong> wants to use your Ledger Desk account.</p>
<form method="post" action="/authorize">
  ${hidden(sp)}
  ${
    demo
      ? `<label for="companyId">Company (test account)</label>
<input id="companyId" name="companyId" value="${parsed.p.companyId || "co-demo-shop"}">
<label for="userId">User (test account)</label>
<input id="userId" name="userId" value="${parsed.p.userId || "slice-owner"}">`
      : `<p>Sign in to your Ledger Desk account first, then come back.</p>`
  }
  <button type="submit" name="allow" value="yes">Allow</button>
  <button type="submit" name="allow" value="no">Deny</button>
</form>`);
  }

  const target = new URL(parsed.p.redirectUri);
  if (parsed.p.state) target.searchParams.set("state", parsed.p.state);
  if (sp.get("allow") !== "yes") {
    target.searchParams.set("error", "access_denied");
    return Response.redirect(target.toString(), 302);
  }
  if (!parsed.p.companyId || !parsed.p.userId) {
    return html("<h1>Sign in first</h1>", 400);
  }
  if (!(await verifyIdentity(parsed.p.companyId, parsed.p.userId))) {
    return html("<h1>That person is not a member of that company.</h1>", 403);
  }
  const code = await store.createCode({
    clientId: parsed.p.clientId,
    redirectUri: parsed.p.redirectUri,
    codeChallenge: parsed.p.codeChallenge,
    companyId: parsed.p.companyId,
    userId: parsed.p.userId,
  });
  target.searchParams.set("code", code);
  return Response.redirect(target.toString(), 302);
}

export async function handleToken(
  request: Request,
  store: OAuthStore,
): Promise<Response> {
  const body = new URLSearchParams(await request.text());
  const grantType = body.get("grant_type");
  if (grantType === "authorization_code") {
    const result = await store.exchangeCode({
      code: body.get("code") ?? "",
      clientId: body.get("client_id") ?? "",
      redirectUri: body.get("redirect_uri") ?? "",
      codeVerifier: body.get("code_verifier") ?? "",
    });
    if (!result.ok) {
      return json({ error: "invalid_grant", error_description: result.error }, 400);
    }
    return json({
      access_token: result.grant.token,
      token_type: "Bearer",
      expires_in: 3600,
      refresh_token: result.grant.refreshToken,
    });
  }
  if (grantType === "refresh_token") {
    const result = await store.refreshGrant({
      refreshToken: body.get("refresh_token") ?? "",
      clientId: body.get("client_id") ?? "",
    });
    if (!result.ok) {
      return json({ error: "invalid_grant", error_description: result.error }, 400);
    }
    return json({
      access_token: result.grant.token,
      token_type: "Bearer",
      expires_in: 3600,
      refresh_token: result.grant.refreshToken,
    });
  }
  return json({ error: "unsupported_grant_type" }, 400);
}
