import { createElement, useState, type ReactElement } from "react";
import type { ReviewItem, ReviewScreenPayload } from "../../src/screens/model";

/**
 * ReviewScreen — the one React component behind both faces (step 22):
 * the MCP App ui:// bundle and the signed approval-link page.
 * Customer data is always text nodes; never HTML.
 *
 * `ReviewScreenView` is pure (no hooks) so server tests can render it;
 * `ReviewScreen` adds draft state for the interactive bundle.
 */

export interface ReviewScreenProps {
  payload: ReviewScreenPayload;
  /** Called with tool name + args; the host (or page) forwards to the server. */
  onToolCall?: (
    name: string,
    args: Record<string, unknown>,
  ) => Promise<{ ok: boolean; message?: string }> | { ok: boolean; message?: string };
}

function badgeClass(status: ReviewItem["status"]): string {
  return `badge badge-${status}`;
}

export interface ReviewScreenViewProps {
  payload: ReviewScreenPayload;
  items: ReviewItem[];
  correcting: string | null;
  draftValue: string;
  status: string;
  busy: boolean;
  onAccept: (item: ReviewItem) => void;
  onStartCorrect: (item: ReviewItem) => void;
  onSaveCorrect: (item: ReviewItem) => void;
  onSubmit: () => void;
  onApprove: () => void;
  onDraftValueChange: (value: string) => void;
}

/** Pure markup: no hooks — used by tests and by ReviewScreen. */
export function ReviewScreenView({
  payload,
  items,
  correcting,
  draftValue,
  status,
  busy,
  onAccept,
  onStartCorrect,
  onSaveCorrect,
  onSubmit,
  onApprove,
  onDraftValueChange,
}: ReviewScreenViewProps): ReactElement {
  return createElement(
    "div",
    { className: "review-app", "data-period": payload.period },
    createElement(
      "header",
      { className: "review-header" },
      createElement("h1", null, `Close review — ${payload.period}`),
      createElement(
        "p",
        { className: "muted" },
        payload.companyName ? `Company: ${payload.companyName}` : "",
        payload.draftSavedAt ? ` · Draft saved ${payload.draftSavedAt}` : " · No draft yet",
      ),
    ),
    createElement(
      "ul",
      { className: "review-list", "aria-label": "Review items" },
      ...items.map((item) =>
        createElement(
          "li",
          { key: item.id, className: "item" },
          createElement(
            "div",
            { className: "item-meta" },
            createElement("span", { className: "item-id" }, item.id),
            createElement(
              "span",
              { className: badgeClass(item.status), "data-status": item.status },
              item.status,
            ),
          ),
          // Text nodes only — a prompt containing HTML is shown literally.
          createElement("p", { className: "item-prompt" }, item.prompt),
          createElement(
            "p",
            { className: "item-suggestion" },
            `Suggested: ${item.suggestion}`,
          ),
          createElement(
            "p",
            { className: "item-reason muted" },
            `Reason: ${item.reason}`,
          ),
          item.status === "corrected" && item.correctedValue
            ? createElement(
                "p",
                { className: "item-corrected" },
                `Corrected to: ${item.correctedValue}`,
              )
            : null,
          createElement(
            "div",
            { className: "row-actions" },
            createElement(
              "button",
              {
                type: "button",
                className: "btn-accept",
                "aria-label": `Accept item ${item.id}`,
                disabled: busy || item.status === "accepted",
                onClick: () => onAccept(item),
              },
              item.status === "accepted" ? "Accepted" : "Accept",
            ),
            createElement(
              "button",
              {
                type: "button",
                className: "btn-correct",
                "aria-label": `Correct item ${item.id}`,
                disabled: busy,
                onClick: () => onStartCorrect(item),
              },
              "Correct",
            ),
          ),
          correcting === item.id
            ? createElement(
                "div",
                { className: "correct-form" },
                createElement(
                  "label",
                  { htmlFor: `correct-${item.id}` },
                  `Correction for ${item.id}`,
                ),
                createElement("input", {
                  id: `correct-${item.id}`,
                  type: "text",
                  value: draftValue,
                  "aria-label": `Correction value for ${item.id}`,
                  onChange: (e: { target: { value: string } }) =>
                    onDraftValueChange(e.target.value),
                }),
                createElement(
                  "button",
                  {
                    type: "button",
                    className: "btn-save-correct",
                    "aria-label": `Save correction for ${item.id}`,
                    disabled: busy || draftValue.length === 0,
                    onClick: () => onSaveCorrect(item),
                  },
                  "Save correction",
                ),
              )
            : null,
        ),
      ),
    ),
    createElement(
      "footer",
      { className: "review-footer row-actions" },
      createElement(
        "button",
        {
          type: "button",
          className: "btn-submit",
          "aria-label": "Submit review",
          disabled: busy,
          onClick: onSubmit,
        },
        "Submit review",
      ),
      payload.canApprove
        ? createElement(
            "button",
            {
              type: "button",
              className: "btn-approve",
              "aria-label": "Approve and close period",
              disabled: busy,
              onClick: onApprove,
            },
            "Approve and close",
          )
        : createElement(
            "p",
            { className: "muted" },
            "Approve is for the reviewer or owner.",
          ),
      createElement("p", { className: "screen-status", "aria-live": "polite" }, status),
    ),
  );
}

/** Interactive component with draft state (bundle entry + approval page). */
export function ReviewScreen({ payload, onToolCall }: ReviewScreenProps): ReactElement {
  const [items, setItems] = useState<ReviewItem[]>(payload.items);
  const [correcting, setCorrecting] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState("");
  const [status, setStatus] = useState<string>("");
  const [busy, setBusy] = useState(false);

  async function callTool(name: string, args: Record<string, unknown>): Promise<void> {
    if (!onToolCall) {
      setStatus(`${name}: no host connection`);
      return;
    }
    setBusy(true);
    try {
      const result = await onToolCall(name, args);
      setStatus(result.ok ? `${name} ok` : result.message ?? `${name} refused`);
      if (result.ok) {
        if (name === "save_review_draft") {
          setItems((prev) =>
            prev.map((it) => {
              if (it.id !== args.itemId) return it;
              if (args.decision === "accept") return { ...it, status: "accepted" };
              return {
                ...it,
                status: "corrected",
                correctedValue: String(args.correctedValue ?? ""),
              };
            }),
          );
          setCorrecting(null);
          setDraftValue("");
        }
      }
    } finally {
      setBusy(false);
    }
  }

  return createElement(ReviewScreenView, {
    payload,
    items,
    correcting,
    draftValue,
    status,
    busy,
    onAccept: (item) => {
      void callTool("save_review_draft", {
        period: payload.period,
        itemId: item.id,
        decision: "accept",
      });
    },
    onStartCorrect: (item) => {
      setCorrecting(item.id);
      setDraftValue(item.correctedValue ?? "");
    },
    onSaveCorrect: (item) => {
      void callTool("save_review_draft", {
        period: payload.period,
        itemId: item.id,
        decision: "correct",
        correctedValue: draftValue,
      });
    },
    onSubmit: () => {
      void callTool("submit_review", {
        period: payload.period,
        idempotencyKey: `submit-${payload.period}-${Date.now()}`,
      });
    },
    onApprove: () => {
      void callTool("approve_close", {
        period: payload.period,
        idempotencyKey: `approve-${payload.period}-${Date.now()}`,
      });
    },
    onDraftValueChange: setDraftValue,
  });
}

export default ReviewScreen;
