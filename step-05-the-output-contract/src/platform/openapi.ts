/**
 * OpenAPI description generated from the one tool layer, so the public API,
 * the worker and the MCP server never drift apart.
 */

import { z } from "zod";
import { TOOL_REGISTRY } from "../tools";

export function buildOpenApi(baseUrl: string): Record<string, unknown> {
  const paths: Record<string, unknown> = {};
  for (const [name, tool] of Object.entries(TOOL_REGISTRY)) {
    if (tool.hidden) continue;
    paths[`/api/v1/tools/${name}`] = {
      post: {
        operationId: name,
        summary: tool.description.split(". ")[0],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: z.toJSONSchema(tool.input as z.ZodType),
            },
          },
        },
        responses: {
          "200": { description: tool.outputSummary },
          "401": { description: "Not signed in." },
          "403": { description: "Refused: role or tenant." },
        },
      },
    };
  }
  return {
    openapi: "3.1.0",
    info: { title: "Ledger Desk API", version: "1.0.0" },
    servers: [{ url: baseUrl }],
    paths,
  };
}
