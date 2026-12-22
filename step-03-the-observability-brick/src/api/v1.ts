import { z } from "zod";
import type { TenantContext } from "../dsor/port";
import type { DsorDoor } from "../dsor/door";
import { executeTool, type ToolResult } from "../tools/execute";
import { actOnApprovalForSession, openApprovalForSession } from "../approval-session";
import { decodeToken, type ApprovalToken } from "../approval";
import type { Session } from "../tenant";
import { assertRole, RoleDenied } from "../tenant";
import type { UsageStore } from "../usage";

/**
 * Small authenticated API (step 20): `/api/v1/...` for the slice.
 * Session comes from the caller (Better Auth cookie / bearer); the company
 * is only session.activeCompanyId. No route takes a company ID as input.
 */

export type ApiRequest = {
  method: string;
  path: string;
  query?: Record<string, string>;
  body?: unknown;
  session: Session | null;
};

export type ApiResponse = {
  status: number;
  json: Record<string, unknown>;
};

function unauthorized(message: string): ApiResponse {
  return { status: 401, json: { error: message } };
}

function forbidden(message: string): ApiResponse {
  return { status: 403, json: { error: message } };
}

function notFound(message: string): ApiResponse {
  return { status: 404, json: { error: message } };
}

function badRequest(message: string): ApiResponse {
  return { status: 400, json: { error: message } };
}

const expenseInput = z.object({
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, "amount must be a decimal string"),
  currency: z.enum(["PKR", "USD"]),
  vendor: z.string().min(1),
  category: z.string().min(1),
  occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  idempotencyKey: z.string().min(8),
});

const approvalActionInput = z.object({
  action: z.enum(["approve", "reject"]),
  token: z.string().min(1),
});

export interface HandleApiOptions {
  door: DsorDoor;
  /** The door for the resolved company, when it differs per company
   * (step 35: a load company runs on Neon, everything else on `door`). */
  doorFor?: (ctx: TenantContext) => DsorDoor;
  approvalSecret: string;
  /** Usage rows (step 25): the worker's shared store, so API calls persist
   * like MCP calls instead of writing into a throwaway store. */
  usage?: UsageStore;
  /** Resolves the tenant from the session only (never from the body). */
  resolve: (session: Session) => Promise<TenantContext | null>;
}

/** Route one API call. Returns 401/403/404/400 without ever leaking another company. */
export async function handleApi(
  opts: HandleApiOptions,
  req: ApiRequest,
): Promise<ApiResponse> {
  if (!req.session?.userId) {
    return unauthorized("Sign in required.");
  }

  const ctx = await opts.resolve(req.session);
  if (!ctx) {
    return forbidden("No active company for this session.");
  }
  const door = opts.doorFor ? opts.doorFor(ctx) : opts.door;

  const path = req.path.replace(/\/+$/, "") || "/";

  if (req.method === "GET" && path === "/api/v1/transactions") {
    try {
      assertRole(ctx.role, "list_transactions");
    } catch (err) {
      if (err instanceof RoleDenied) return forbidden(err.message);
      throw err;
    }
    const month = req.query?.month;
    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return badRequest("month query parameter must be YYYY-MM");
    }
    const result = await executeTool(door, ctx, "list_transactions", {
      month,
    }, { usage: opts.usage });
    if (!result.ok) {
      return { status: 403, json: { error: result.error ?? "refused" } };
    }
    return { status: 200, json: { ok: true, ...resultToJson(result) } };
  }

  if (req.method === "POST" && path === "/api/v1/expenses") {
    try {
      assertRole(ctx.role, "record_expense");
    } catch (err) {
      if (err instanceof RoleDenied) return forbidden(err.message);
      throw err;
    }
    if (req.body && typeof req.body === "object" && ("companyId" in req.body || "company_id" in req.body)) {
      return badRequest("A company ID in the body is refused.");
    }
    const parsed = expenseInput.safeParse(req.body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message ?? "invalid body");
    }
    const result = await executeTool(door, ctx, "record_expense", {
      ...parsed.data,
    }, { usage: opts.usage });
    if (!result.ok) {
      return { status: 403, json: { error: result.error ?? "refused" } };
    }
    return { status: 201, json: { ok: true, ...resultToJson(result) } };
  }

  if (req.method === "POST" && path === "/api/v1/approvals") {
    try {
      assertRole(ctx.role, "approve");
    } catch (err) {
      if (err instanceof RoleDenied) return forbidden(err.message);
      throw err;
    }
    const parsed = approvalActionInput.safeParse(req.body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message ?? "invalid body");
    }
    const token = decodeToken(parsed.data.token);
    if (!token) return badRequest("approval token is not readable");
    const result = await actOnApprovalForSession(
      opts.approvalSecret,
      token,
      req.session,
      parsed.data.action,
    );
    if (!result.ok) {
      if (result.error.kind === "wrong_reviewer" || result.error.kind === "wrong_company") {
        return forbidden(result.error.reason);
      }
      if (result.error.kind === "expired") {
        return { status: 410, json: { error: "This approval link has expired." } };
      }
      return badRequest(result.error.reason);
    }
    return {
      status: 200,
      json: { ok: true, status: result.resolved.status, matterId: result.token.matterId },
    };
  }

  if (req.method === "GET" && path.startsWith("/api/v1/approvals/")) {
    const encoded = decodeURIComponent(path.slice("/api/v1/approvals/".length));
    const token = decodeToken(encoded);
    if (!token) return notFound("unknown approval");
    const result = await openApprovalForSession(
      opts.approvalSecret,
      token,
      req.session,
    );
    if (!result.ok) {
      if (result.error.kind === "wrong_reviewer" || result.error.kind === "wrong_company") {
        return forbidden(result.error.reason);
      }
      if (result.error.kind === "expired") {
        return { status: 410, json: { error: "This approval link has expired." } };
      }
      return badRequest(result.error.reason);
    }
    return {
      status: 200,
      json: {
        ok: true,
        matterId: token.matterId,
        summary: undefined,
        status: result.resolved.status,
      },
    };
  }

  return notFound("no such API route");
}

function resultToJson(result: ToolResult): Record<string, unknown> {
  return {
    summary: result.summary,
    data: result.data ?? null,
    correlationId: result.correlationId,
  };
}

export type { ApprovalToken };
