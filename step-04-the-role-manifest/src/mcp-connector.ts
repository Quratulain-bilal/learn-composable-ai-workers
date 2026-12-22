import { z } from "zod";
import { spendOnSupplies } from "./supplies";

// MCP Connector Configuration
export const MCP_CONNECTOR_CONFIG = {
  name: "Ledger Desk Worker",
  version: "1.0.0",
  description: "MCP connector for Ledger Desk accounting worker",
  author: "Ledger Desk",
  owner: "venture",
};

// MCP Tool: spend_on_supplies
export const spendMCP = {
  name: "spend_on_supplies",
  description: "Read what this shop spent on supplies in one month (format YYYY-MM). Read-only.",
  parameters: z.object({ month: z.string() }),
  execute: async ({ month }: { month: string }) => JSON.stringify(spendOnSupplies(month)),
};

// MCP Connector Endpoints
export const MCP_ENDPOINTS = {
  spendOnSupplies: {
    method: "POST" as const,
    path: "/mcp/spend-on-supplies",
    description: "Get supplies spend for a month",
    schema: spendMCP.parameters,
  },
  // Additional MCP endpoints can be added here
};

// MCP Health Check
export const MCP_HEALTH_CHECK = {
  path: "/mcp/health",
  method: "GET" as const,
  description: "Check MCP connector health and status",
  handler: async () => {
    return {
      status: "ok",
      connector: "Ledger Desk Worker",
      version: "1.0.0",
      timestamp: new Date().toISOString(),
    };
  },
};

// Type exports for TypeScript users
export type MCPConnentorConfig = typeof MCP_CONNECTOR_CONFIG;
export type MCPEndpoints = typeof MCP_ENDPOINTS;
export type MCPHealthCheck = typeof MCP_HEALTH_CHECK;
export type spendMCP = typeof spendMCP;

// No combined export block - use individual exports above