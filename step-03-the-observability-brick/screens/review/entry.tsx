import { createElement, useState, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@modelcontextprotocol/ext-apps";
import { ReviewScreen } from "./ReviewScreen";
import type { ReviewScreenPayload } from "../../src/screens/model";

/**
 * MCP App entry: connects to the host with the official App bridge
 * (postMessage + ui/initialize), receives the tool-result payload, and
 * mounts ReviewScreen. Customer data arrives only as the tool result —
 * never as HTML. The approval-link page injects `__LEDGER_REVIEW_PAYLOAD__`
 * instead and never connects.
 */

declare global {
  interface Window {
    __LEDGER_REVIEW_PAYLOAD__?: ReviewScreenPayload;
    // Minimal host bridge used when the full ext-apps runtime is absent
    // (local file preview / approval page); the real host uses App.connect.
    __LEDGER_HOST__?: {
      callTool: (
        name: string,
        args: Record<string, unknown>,
      ) => Promise<{ ok: boolean; message?: string }>;
    };
  }
}

const EMPTY_PAYLOAD: ReviewScreenPayload = {
  period: "",
  companyName: "",
  canApprove: false,
  items: [],
};

/** Pull the screen payload out of a CallToolResult (structured or JSON text). */
function payloadFromToolResult(result: {
  content?: ReadonlyArray<unknown>;
  structuredContent?: unknown;
}): ReviewScreenPayload | null {
  const structured = result.structuredContent as
    | { payload?: ReviewScreenPayload }
    | undefined;
  if (structured?.payload && Array.isArray(structured.payload.items)) {
    return structured.payload;
  }
  for (const block of result.content ?? []) {
    if (!block || typeof block !== "object") continue;
    const b = block as { type?: unknown; text?: unknown };
    if (b.type !== "text" || typeof b.text !== "string") continue;
    try {
      const parsed: unknown = JSON.parse(b.text);
      if (
        parsed &&
        typeof parsed === "object" &&
        Array.isArray((parsed as ReviewScreenPayload).items)
      ) {
        return parsed as ReviewScreenPayload;
      }
    } catch {
      /* not JSON — the text answer block */
    }
  }
  return null;
}

function readFallbackPayload(): ReviewScreenPayload | null {
  const fromWindow = window.__LEDGER_REVIEW_PAYLOAD__;
  if (fromWindow) return fromWindow;
  const el = document.getElementById("review-payload");
  if (el?.textContent) {
    try {
      return JSON.parse(el.textContent) as ReviewScreenPayload;
    } catch {
      /* fall through */
    }
  }
  return null;
}

async function callToolViaApp(
  app: App,
  name: string,
  args: Record<string, unknown>,
): Promise<{ ok: boolean; message?: string }> {
  const host = window.__LEDGER_HOST__;
  if (host) return host.callTool(name, args);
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

function ReviewRoot({
  initial,
  onToolCall,
  onReady,
}: {
  initial: ReviewScreenPayload;
  onToolCall: (
    name: string,
    args: Record<string, unknown>,
  ) => Promise<{ ok: boolean; message?: string }>;
  onReady: (set: (p: ReviewScreenPayload) => void) => void;
}): ReactElement {
  const [payload, setPayload] = useState<ReviewScreenPayload>(initial);
  onReady(setPayload);
  return createElement(ReviewScreen, { payload, onToolCall });
}

const rootEl = document.getElementById("root");
if (rootEl) {
  const root = createRoot(rootEl);
  const app = new App({ name: "Ledger Desk Review", version: "0.1.0" });
  let setPayload: ((p: ReviewScreenPayload) => void) | null = null;
  const initial = readFallbackPayload() ?? EMPTY_PAYLOAD;
  const onToolCall = (name: string, args: Record<string, unknown>) =>
    callToolViaApp(app, name, args);

  // Register before connect so the initial tool-result is not missed.
  app.ontoolresult = (result) => {
    const next = payloadFromToolResult(result);
    if (next && setPayload) setPayload(next);
  };

  root.render(
    createElement(ReviewRoot, {
      initial,
      onToolCall,
      onReady: (set) => {
        setPayload = set;
      },
    }),
  );

  // Approval page / local preview has no host — skip the handshake.
  if (!window.__LEDGER_HOST__ && window.parent !== window) {
    void app.connect().catch((err: unknown) => {
      console.warn("[ledger-desk] MCP App connect failed", err);
    });
  }
}
