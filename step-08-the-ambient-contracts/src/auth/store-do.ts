import { DurableObject } from "cloudflare:workers";
import { memoryAdapter } from "@better-auth/memory-adapter";
import {
  activeRole,
  createAuth,
  freshAuthDb,
  orgRoleToRole,
  sessionFromAuth,
  type Auth,
  type Role,
} from "../auth.ts";

export interface ResolvedAuthSession {
  userId: string;
  activeCompanyId?: string;
  role?: "owner" | "reviewer" | "viewer";
}

type AuthStoreEnv = { BETTER_AUTH_SECRET?: string };

/**
 * The one home for sign-in (steps 20/26). Better Auth runs inside this
 * Durable Object so every account, session and membership is in one place:
 * the memory adapter on its own lost the user between two requests (the
 * production bug "User is not a member of the organization" — the account
 * was created in one Worker isolate and read from another). The whole
 * table set is one structured-cloned value under the "db" key, saved after
 * every operation; a fresh DO loads it back.
 */
export class AuthStoreDO extends DurableObject<AuthStoreEnv> {
  private db: { [key: string]: unknown[] } | null = null;
  private readonly auths = new Map<string, Auth>();

  constructor(ctx: DurableObjectState, env: AuthStoreEnv) {
    super(ctx, env);
  }

  private async load(): Promise<{ [key: string]: unknown[] }> {
    if (!this.db) {
      const stored = await this.ctx.storage.get<{ [key: string]: unknown[] }>("db");
      this.db = stored ?? freshAuthDb();
    }
    const db = this.db;
    if (!db) throw new Error("auth store unavailable");
    return db;
  }

  private async save(): Promise<void> {
    if (this.db) await this.ctx.storage.put("db", this.db);
  }

  private authFor(origin: string, db: { [key: string]: unknown[] }): Auth {
    const cached = this.auths.get(origin);
    if (cached) return cached;
    const secret = this.env.BETTER_AUTH_SECRET;
    if (!secret) throw new Error("BETTER_AUTH_SECRET not configured");
    const auth = createAuth({
      secret,
      baseURL: origin,
      database: memoryAdapter(db),
    });
    this.auths.set(origin, auth);
    return auth;
  }

  /** Mount point for every /api/auth/* request the Worker forwards. */
  override async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const db = await this.load();
    const auth = this.authFor(url.origin, db);
    try {
      const res = await auth.handler(request);
      await this.save();
      return res;
    } catch (err) {
      await this.save();
      throw err;
    }
  }

  /**
   * Validate a cookie header and re-check company membership in the same
   * store, so the answer is always about the one true set of rows. The
   * Worker calls this on every signed-in request.
   */
  async resolveSession(
    origin: string,
    cookieHeader: string,
  ): Promise<ResolvedAuthSession | null> {
    const db = await this.load();
    const auth = this.authFor(origin, db);
    const headers = new Headers(cookieHeader ? { cookie: cookieHeader } : {});
    try {
      const betterSession = await auth.api.getSession({ headers });
      const mapped = sessionFromAuth(betterSession);
      if (!mapped) return null;
      if (!mapped.activeCompanyId) {
        await this.save();
        return { userId: mapped.userId };
      }
      const role = await activeRole(auth, headers, mapped.activeCompanyId);
      await this.save();
      if (!role) return { userId: mapped.userId };
      return {
        userId: mapped.userId,
        activeCompanyId: mapped.activeCompanyId,
        role,
      };
    } catch {
      await this.save();
      return null;
    }
  }

  /**
   * Membership for an OAuth access token (the MCP connector). The grant
   * names the company, but the role is re-read from the same member table
   * sign-in writes - the isolate's memory store only sees web sign-ins that
   * happened in that isolate, which is how a connector got
   * `identity_missing` on a fresh isolate. Fail closed: no row, no role.
   */
  async grantRole(userId: string, companyId: string): Promise<Role | null> {
    const db = await this.load();
    const rows = (db.member ?? []) as Array<{
      userId?: string;
      organizationId?: string;
      role?: string;
    }>;
    const hit = rows.find(
      (m) => m.userId === userId && m.organizationId === companyId,
    );
    return hit ? orgRoleToRole(String(hit.role ?? "")) : null;
  }
}
