import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

// The worker reaches the sandbox sources only through MCP, never by importing
// the fixtures. The tenant and the clock travel as headers, set here from the
// worker's own configuration - never from a tool argument.

export interface SourcesConfig {
  /** The service binding to the sources Worker (or a stand-in in tests). */
  fetcher: Fetcher;
  /** Bearer token the sources Worker maps to a tenant on its own side. */
  token: string;
  /** The simulated clock, ISO 8601 with +05:00. */
  now: string;
}

export type SourcesTool =
  | "mail_search"
  | "bank_transactions"
  | "calendar_list"
  | "documents_read";

/** Call one read-only sources tool and return its text content. */
export async function callSourcesTool(
  config: SourcesConfig,
  tool: SourcesTool,
  args: Record<string, unknown>,
): Promise<string> {
  const client = new Client({ name: "ambient-step-01-worker", version: "0.1.0" });
  const transport = new StreamableHTTPClientTransport(new URL("https://sources.internal/mcp"), {
    fetch: async (input, init) => {
      const request = new Request(input, init);
      const headers = new Headers(request.headers);
      headers.set("authorization", `Bearer ${config.token}`);
      headers.set("x-simulated-now", config.now);
      return config.fetcher.fetch(new Request(request, { headers }));
    },
  });
  await client.connect(transport);
  try {
    const result = await client.callTool({ name: tool, arguments: args });
    const content = result.content as { type: string; text?: string }[];
    return content
      .filter((block) => block.type === "text")
      .map((block) => block.text ?? "")
      .join("\n");
  } finally {
    await client.close();
  }
}
