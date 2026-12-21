import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";
import { bankTransactions, calendarList, documentsRead, mailSearch } from "./tools";
import { portalPage, portalPost } from "./portal";

type Env = { TENANT_TOKENS?: string };

// Before the reference day starts, nothing has arrived.
const DEFAULT_NOW = "2027-03-01T00:00:00+05:00";

/**
 * The tenant comes from the verified caller (a bearer token mapped to a tenant
 * on the server), never from a tool argument.
 */
function tenantFor(request: Request, env: Env): string | null {
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  try {
    const map = JSON.parse(env.TENANT_TOKENS ?? "{}") as Record<string, string>;
    return map[token] ?? null;
  } catch {
    return null;
  }
}

function simulatedNow(request: Request): string {
  const value = request.headers.get("x-simulated-now");
  return value && !Number.isNaN(Date.parse(value)) ? value : DEFAULT_NOW;
}

function text(value: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value) }] };
}

const unverified = text({ error: "unverified caller" });

const readOnly = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    // The stand-in portal (step 13) comes first: it serves HTML pages, and
    // everything else is the MCP sources. Simulation evidence only.
    const url = new URL(request.url);
    if (url.pathname.startsWith("/portal/")) {
      const page = url.pathname.replace("/portal/", "");
      const tenant = url.searchParams.get("tenant") ?? "";
      if (request.method === "POST") {
        return Promise.resolve(portalPost(page, tenant, new URLSearchParams(request.method === "POST" ? "\u0026" : "")))
          .then(async () => {
            const form = new URLSearchParams(await request.text());
            return portalPost(page, tenant, form);
          });
      }
      return Promise.resolve(portalPage(page, tenant));
    }
    const tenant = tenantFor(request, env);
    const now = simulatedNow(request);
    const handler = createMcpHandler(() => {
      const server = new McpServer({ name: "ambient-sources", version: "0.1.0" });
      server.registerTool(
        "mail_search",
        {
          description:
            "Search this customer's mailbox for messages that have arrived by the simulated time. Read-only.",
          inputSchema: { query: z.string(), limit: z.int().positive().optional() },
          annotations: readOnly,
        },
        async (args) => (tenant ? text(mailSearch(tenant, now, args)) : unverified),
      );
      server.registerTool(
        "bank_transactions",
        {
          description:
            "This customer's bank feed rows that have arrived by the simulated time. Read-only.",
          inputSchema: { from: z.iso.date().optional(), to: z.iso.date().optional() },
          annotations: readOnly,
        },
        async (args) => (tenant ? text(bankTransactions(tenant, now, args)) : unverified),
      );
      server.registerTool(
        "calendar_list",
        {
          description:
            "This customer's calendar entries that have arrived by the simulated time. Read-only.",
          inputSchema: { from: z.iso.date().optional(), to: z.iso.date().optional() },
          annotations: readOnly,
        },
        async (args) => (tenant ? text(calendarList(tenant, now, args)) : unverified),
      );
      server.registerTool(
        "documents_read",
        {
          description:
            "This customer's documents that have arrived by the simulated time, optionally one by source ID. Read-only.",
          inputSchema: { sourceId: z.string().optional() },
          annotations: readOnly,
        },
        async (args) => (tenant ? text(documentsRead(tenant, now, args)) : unverified),
      );
      return server;
    });
    return handler(request, env, ctx) as Promise<Response>;
  },
};
