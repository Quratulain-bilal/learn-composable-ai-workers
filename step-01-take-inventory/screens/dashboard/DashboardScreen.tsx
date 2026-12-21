import { createElement, useState, type ReactElement } from "react";
import type { DashboardPayload, DashboardPartData } from "../../src/dashboard/model";

/**
 * Step 37: the dashboard screen. Every value on it was fetched by the server
 * as the signed-in person; this file only draws. Untrusted record text is
 * always rendered as React text, never as markup (20.7).
 */

export interface DashboardScreenProps {
  payload: DashboardPayload;
  onToolCall: (
    name: string,
    args: Record<string, unknown>,
  ) => Promise<{ ok: boolean; message?: string }>;
}

/** Micro-units string to a readable amount. */
function money(micro: string, currency: string): string {
  const v = BigInt(micro);
  const sign = v < 0n ? "-" : "";
  const abs = v < 0n ? -v : v;
  return `${sign}${currency} ${abs / 1_000_000n}.${(abs % 1_000_000n).toString().padStart(6, "0")}`;
}

function PartHeading({ id, children }: { id: string; children?: string }): ReactElement {
  return createElement("h2", { id, className: "part-title" }, children ?? "");
}

// --- status board ----------------------------------------------------------
interface CloseStatusData {
  period?: string;
  status?: string;
  openQuestions?: number;
  exceptions?: number;
  asOf?: string;
}

export function StatusBoard({ data }: { data: CloseStatusData }): ReactElement {
  return createElement(
    "div",
    null,
    createElement(PartHeading, { id: "p-status" }, "Close status"),
    createElement(
      "dl",
      { "aria-labelledby": "p-status", className: "rows" },
      createElement("dt", null, "Period"),
      createElement("dd", null, data.period ?? "-"),
      createElement("dt", null, "Status"),
      createElement("dd", null, createElement("span", { className: "badge" }, data.status ?? "unknown")),
      createElement("dt", null, "Open questions"),
      createElement("dd", null, String(data.openQuestions ?? 0)),
      createElement("dt", null, "Exceptions"),
      createElement("dd", null, String(data.exceptions ?? 0)),
    ),
  );
}

// --- comparison ------------------------------------------------------------
interface AskBooksData {
  answer?: string;
  citations?: Array<{ document?: string; version?: string }>;
  period?: string;
  asOf?: string;
  abstained?: boolean;
}

export function Comparison({ query, data }: { query: string; data: AskBooksData }): ReactElement {
  return createElement(
    "div",
    null,
    createElement(PartHeading, { id: "p-cmp" }, query.replace(/_/g, " ")),
    createElement("p", { className: "answer" }, data.answer ?? "No answer."),
    data.period
      ? createElement("p", { className: "muted" }, `Period ${data.period}${data.asOf ? `, as of ${data.asOf}` : ""}`)
      : null,
    data.citations && data.citations.length > 0
      ? createElement(
          "ul",
          { className: "muted citations", "aria-label": "Sources" },
          data.citations.map((c, i) =>
            createElement("li", { key: i }, `${c.document ?? "source"} ${c.version ?? ""}`.trim()),
          ),
        )
      : null,
    data.abstained ? createElement("p", { className: "muted" }, "The books could not answer this one; nothing is guessed.") : null,
  );
}

// --- trend -----------------------------------------------------------------
interface TrendData {
  points?: Array<{ month: string; totals: Array<{ currency: string; amount: string }> }>;
}

export function Trend({ data }: { data: TrendData }): ReactElement {
  const points = data.points ?? [];
  const maxPkr = points.reduce((max, p) => {
    const v = BigInt(p.totals.find((t) => t.currency === "PKR")?.amount ?? "0");
    return v > max ? v : max;
  }, 0n);
  return createElement(
    "div",
    null,
    createElement(PartHeading, { id: "p-trend" }, "Spend by month"),
    createElement(
      "ul",
      { "aria-labelledby": "p-trend", className: "trend" },
      points.map((p) => {
        const pkr = p.totals.find((t) => t.currency === "PKR");
        const amount = BigInt(pkr?.amount ?? "0");
        const width = maxPkr === 0n ? 0 : Number((amount * 100n) / maxPkr);
        const others = p.totals.filter((t) => t.currency !== "PKR");
        return createElement(
          "li",
          { key: p.month },
          createElement(
            "span",
            { className: "trend-label" },
            `${p.month}: ${pkr ? money(pkr.amount, "PKR") : "PKR 0.000000"}${
              others.length
                ? ` (+ ${others.map((o) => money(o.amount, o.currency)).join(", ")})`
                : ""
            }`,
          ),
          createElement("span", {
            className: "trend-bar",
            style: { width: `${Math.max(width, 2)}%` },
            "aria-hidden": "true",
          }),
        );
      }),
    ),
    points.length === 0 ? createElement("p", { className: "muted" }, "No entries in these months.") : null,
  );
}

// --- action list -----------------------------------------------------------
interface ActionItem {
  id: string;
  label: string;
  tool: string;
  args: Record<string, unknown>;
}
interface ActionData {
  items?: ActionItem[];
}

export function ActionList({
  data,
  onToolCall,
}: {
  data: ActionData;
  onToolCall: DashboardScreenProps["onToolCall"];
}): ReactElement {
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string>("");
  const items = data.items ?? [];
  return createElement(
    "div",
    null,
    createElement(PartHeading, { id: "p-actions" }, "To act on"),
    items.length === 0
      ? createElement("p", { className: "muted" }, "Nothing waiting.")
      : createElement(
          "ul",
          { "aria-labelledby": "p-actions", className: "actions" },
          items.map((item) =>
            createElement(
              "li",
              { key: item.id },
              createElement(
                "button",
                {
                  type: "button",
                  "aria-busy": busy === item.id,
                  onClick: async () => {
                    setBusy(item.id);
                    setNote("");
                    const r = await onToolCall(item.tool, item.args);
                    setBusy(null);
                    setNote(
                      r.ok
                        ? `Opened: ${item.label}`
                        : `Could not open ${item.label}: ${r.message ?? "refused"}`,
                    );
                  },
                },
                busy === item.id ? "Opening…" : item.label || item.id,
              ),
              createElement("span", { className: "muted" }, ` (${item.id})`),
            ),
          ),
        ),
    createElement("p", { role: "status", "aria-live": "polite", className: "muted" }, note),
  );
}

// --- figure ----------------------------------------------------------------
export function Figure({ query, data }: { query: string; data: AskBooksData }): ReactElement {
  return createElement(
    "figure",
    { "aria-labelledby": "p-fig" },
    createElement(PartHeading, { id: "p-fig" }, query.replace(/_/g, " ")),
    createElement("p", { className: "figure" }, data.answer ?? "-"),
    createElement(
      "figcaption",
      { className: "muted" },
      `Source: the books${data.period ? `, period ${data.period}` : ""}${data.asOf ? `, as of ${data.asOf}` : ""}.`,
    ),
  );
}

// --- the screen ------------------------------------------------------------
function partLabel(p: DashboardPartData): string {
  return `${p.part.replace(/_/g, " ")}: ${p.query.replace(/_/g, " ")}`;
}

export function DashboardScreen({
  payload,
  onToolCall,
}: DashboardScreenProps): ReactElement {
  return createElement(
    "main",
    { "aria-labelledby": "dash-title", className: "dash" },
    createElement("h1", { id: "dash-title" }, payload.title),
    createElement("p", { className: "muted" }, `As of ${payload.asOf}`),
    createElement(
      "p",
      { role: "status", "aria-live": "polite", className: "sr-only" },
      `Dashboard updated: ${payload.parts.length} part(s).`,
    ),
    payload.parts.map((p, i) =>
      createElement(
        "section",
        { key: i, "aria-label": partLabel(p), className: "part" },
        p.part === "status_board"
          ? createElement(StatusBoard, { data: p.data as CloseStatusData })
          : p.part === "comparison"
            ? createElement(Comparison, { query: p.query, data: p.data as AskBooksData })
            : p.part === "trend"
              ? createElement(Trend, { data: p.data as TrendData })
              : p.part === "action_list"
                ? createElement(ActionList, { data: p.data as ActionData, onToolCall })
                : createElement(Figure, { query: p.query, data: p.data as AskBooksData }),
      ),
    ),
    createElement("h2", { className: "part-title" }, "In words"),
    createElement("p", { className: "answer" }, payload.answer),
  );
}
