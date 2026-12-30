/**
 * OAuth 2.1 for the MCP connector (authorization code + PKCE, dynamic client
 * registration). Memory is the honest local stand-in for the token tables;
 * in production the same contract is served by OAuthStoreDO (a Durable
 * Object), because a Worker's memory does not survive across isolates or
 * deploys - a client registered in one request must be found in the next.
 * The MCP spec's discovery points customers at these endpoints.
 *
 * Nothing here trusts the model: the person consents in the browser, the
 * token is bound to one company and user, and every call is still checked
 * by the tenant module and the door.
 */

import type { Role } from "../tenant/index.ts";

export interface OAuthClient {
  clientId: string;
  clientName?: string;
  redirectUris: string[];
  createdAt: string;
}

export interface AuthCode {
  code: string;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  companyId: string;
  userId: string;
  expiresAt: number;
}

export interface AccessGrant {
  token: string;
  refreshToken: string;
  clientId: string;
  companyId: string;
  userId: string;
  expiresAt: number;
  refreshExpiresAt: number;
}

export interface RegisterClientInput {
  clientName?: string;
  redirectUris: string[];
}

export interface CreateCodeInput {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  companyId: string;
  userId: string;
}

export interface ExchangeCodeInput {
  code: string;
  clientId: string;
  redirectUri: string;
  codeVerifier: string;
}

export interface RefreshGrantInput {
  refreshToken: string;
  clientId: string;
}

export type ExchangeResult =
  | { ok: true; grant: AccessGrant }
  | { ok: false; error: string };

/** Who a live access token is bound to (never taken from the request). */
export interface TokenIdentity {
  companyId: string;
  userId: string;
}

/**
 * The store the worker uses. Memory in tests, OAuthStoreDO in production;
 * both implement this contract, so the routes never care which one runs.
 */
export interface OAuthStore {
  registerClient(input: RegisterClientInput): Promise<OAuthClient>;
  getClient(clientId: string): Promise<OAuthClient | undefined>;
  createCode(input: CreateCodeInput): Promise<string>;
  exchangeCode(input: ExchangeCodeInput): Promise<ExchangeResult>;
  refreshGrant(input: RefreshGrantInput): Promise<ExchangeResult>;
  validate(accessToken: string): Promise<TokenIdentity | null>;
}

/** Everything the store holds, so a Durable Object can save and restore it. */
export interface OAuthSnapshot {
  clients: [string, OAuthClient][];
  codes: [string, AuthCode][];
  access: [string, AccessGrant][];
  refresh: [string, string][];
}

const ACCESS_TTL_MS = 60 * 60 * 1000;
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const CODE_TTL_MS = 10 * 60 * 1000;

function randomToken(prefix: string): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return (
    prefix +
    [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("")
  );
}

function base64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** S256: BASE64URL(SHA-256(verifier)) must equal the challenge. */
export async function pkceMatches(
  verifier: string,
  challenge: string,
): Promise<boolean> {
  if (verifier.length < 43 || verifier.length > 128) return false;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );
  return base64url(new Uint8Array(digest)) === challenge;
}

export class MemoryOAuthStore implements OAuthStore {
  private readonly clients = new Map<string, OAuthClient>();
  private readonly codes = new Map<string, AuthCode>();
  private readonly access = new Map<string, AccessGrant>();
  private readonly refresh = new Map<string, string>(); // refresh token -> access token

  async registerClient(input: RegisterClientInput): Promise<OAuthClient> {
    const client: OAuthClient = {
      clientId: randomToken("ldc_"),
      ...(input.clientName ? { clientName: input.clientName } : {}),
      redirectUris: [...input.redirectUris],
      createdAt: new Date().toISOString(),
    };
    this.clients.set(client.clientId, client);
    return client;
  }

  async getClient(clientId: string): Promise<OAuthClient | undefined> {
    return this.clients.get(clientId);
  }

  async createCode(input: CreateCodeInput): Promise<string> {
    const code = randomToken("ldcode_");
    this.codes.set(code, {
      code,
      ...input,
      expiresAt: Date.now() + CODE_TTL_MS,
    });
    return code;
  }

  async exchangeCode(input: ExchangeCodeInput): Promise<ExchangeResult> {
    const stored = this.codes.get(input.code);
    if (!stored) return { ok: false, error: "invalid_grant: unknown or used code" };
    // Single use, whatever the outcome.
    this.codes.delete(input.code);
    if (stored.expiresAt < Date.now()) return { ok: false, error: "invalid_grant: expired code" };
    if (stored.clientId !== input.clientId) return { ok: false, error: "invalid_grant: client mismatch" };
    if (stored.redirectUri !== input.redirectUri) return { ok: false, error: "invalid_grant: redirect mismatch" };
    if (!(await pkceMatches(input.codeVerifier, stored.codeChallenge))) {
      return { ok: false, error: "invalid_grant: PKCE verification failed" };
    }
    return { ok: true, grant: this.issue(stored.clientId, stored.companyId, stored.userId) };
  }

  async refreshGrant(input: RefreshGrantInput): Promise<ExchangeResult> {
    const accessToken = this.refresh.get(input.refreshToken);
    const old = accessToken ? this.access.get(accessToken) : undefined;
    if (!old || old.clientId !== input.clientId) {
      return { ok: false, error: "invalid_grant: unknown refresh token" };
    }
    if (old.refreshExpiresAt < Date.now()) {
      return { ok: false, error: "invalid_grant: expired refresh token" };
    }
    this.access.delete(old.token);
    this.refresh.delete(input.refreshToken);
    return { ok: true, grant: this.issue(old.clientId, old.companyId, old.userId) };
  }

  private issue(clientId: string, companyId: string, userId: string): AccessGrant {
    const now = Date.now();
    const grant: AccessGrant = {
      token: randomToken("ldo_"),
      refreshToken: randomToken("ldr_"),
      clientId,
      companyId,
      userId,
      expiresAt: now + ACCESS_TTL_MS,
      refreshExpiresAt: now + REFRESH_TTL_MS,
    };
    this.access.set(grant.token, grant);
    this.refresh.set(grant.refreshToken, grant.token);
    return grant;
  }

  /** The resource server's check: a live access token -> who it is. */
  async validate(accessToken: string): Promise<TokenIdentity | null> {
    const grant = this.access.get(accessToken);
    if (!grant || grant.expiresAt < Date.now()) return null;
    return { companyId: grant.companyId, userId: grant.userId };
  }

  /** Everything held, for a Durable Object's storage. */
  snapshot(): OAuthSnapshot {
    return {
      clients: [...this.clients],
      codes: [...this.codes],
      access: [...this.access],
      refresh: [...this.refresh],
    };
  }

  /** Restore a snapshot (a fresh object, not a merge). */
  hydrate(snapshot: OAuthSnapshot): void {
    this.clients.clear();
    this.codes.clear();
    this.access.clear();
    this.refresh.clear();
    for (const [k, v] of snapshot.clients) this.clients.set(k, v);
    for (const [k, v] of snapshot.codes) this.codes.set(k, v);
    for (const [k, v] of snapshot.access) this.access.set(k, v);
    for (const [k, v] of snapshot.refresh) this.refresh.set(k, v);
  }
}

export type ConsentIdentity = { companyId: string; userId: string };

/** A role is resolved from membership at use time - never from the token request. */
export type ConsentRole = Role;
