import { createElement, useState, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@modelcontextprotocol/ext-apps";
import { DashboardScreen } from "./DashboardScreen";
import type { DashboardPayload } from "../../src/dashboard/model.ts";

/**
 * MCP App entry for the dashboard (step 37): connects to the host with the
 * official App bridge, receives the tool-result payload, and mounts
 * DashboardScreen. Customer data arrives only as the tool result - never as
 * HTML.
 */

declare global {
  interface Window {
    __LEDGER_DASH_PAYLOAD__?: DashboardPayload;
  }
}

const EMPTY: DashboardPayload = { title: "", asOf: "", answer: "", parts: [] };

function payloadFromToolResult(result: {
  content?: ReadonlyArray<unknown>;
  structuredContent?: unknown;
}): DashboardPayload | null {
  const structured = result.structuredContent as DashboardPayload | undefined;
  if (structured?.parts && Array.isArray(structured.parts)) return structured;
  for (const block of result.content ?? []) {
    if (!block || typeof block !== "object") continue;
    const b = block as { type?: unknown; text?: unknown };
    if (b.type !== "text" || typeof b.text !== "string") continue;
    try {
      const parsed: unknown = JSON.parse(b.text);
      if (
        parsed &&
        typeof parsed === "object" &&
        Array.isArray((parsed as DashboardPayload).parts)
      ) {
        return parsed as DashboardPayload;
      }
    } catch {
      /* not JSON - the plain text answer */
    }
  }
  return null;
}

async function callToolViaApp(
  app: App,
  name: string,
  args: Record<string, unknown>,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const result = await app.callServerTool({ name, arguments: args });
    const blocks = Array.isArray(result?.content) ? result.content : [];
    const firstText = blocks.find(
      (c) => c && typeof c === "object" && (c as { type?: string }).type === "text",
    ) as { text?: string } | undefined;
    return { ok: !result?.isError, message: firstText?.text };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : String(err) };
  }
}

function Root({
  initial,
  onToolCall,
  onReady,
}: {
  initial: DashboardPayload;
  onToolCall: (name: string, args: Record<string, unknown>) => Promise<{ ok: boolean; message?: string }>;
  onReady: (set: (p: DashboardPayload) => void) => void;
}): ReactElement {
  const [payload, setPayload] = useState<DashboardPayload>(initial);
  onReady(setPayload);
  return createElement(DashboardScreen, { payload, onToolCall });
}

const rootEl = document.getElementById("root");
if (rootEl) {
  const root = createRoot(rootEl);
  const app = new App({ name: "Ledger Desk Dashboard", version: "0.1.0" });
  let setPayload: ((p: DashboardPayload) => void) | null = null;
  const initial = window.__LEDGER_DASH_PAYLOAD__ ?? EMPTY;

  // Register before connect so the initial tool-result is not missed.
  app.ontoolresult = (result) => {
    const next = payloadFromToolResult(result);
    if (next && setPayload) setPayload(next);
  };

  root.render(
    createElement(Root, {
      initial,
      onToolCall: (name, args) => callToolViaApp(app, name, args),
      onReady: (set) => {
        setPayload = set;
      },
    }),
  );

  if (window.parent !== window) {
    void app.connect().catch((err: unknown) => {
      console.warn("[ledger-desk] dashboard MCP App connect failed", err);
    });
  }
}
