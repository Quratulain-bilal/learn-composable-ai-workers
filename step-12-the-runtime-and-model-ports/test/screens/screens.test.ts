/**
 * Step 22 — review screen checklist tests.
 * Text answers stay in chat; payloads stay small and text-only;
 * hidden tools are still role-checked; drafts never cross people or companies.
 */
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { ReviewScreenView, ReviewScreen } from "../../screens/review/ReviewScreen";
import {
  buildReviewTextAnswer,
  parseTextReviewCommand,
  serializeScreenPayload,
  ScreenPayloadTooLarge,
  type ReviewScreenPayload,
  type ReviewItem,
} from "../../src/screens/model";
import {
  applyDecision,
  draftStoreKey,
  MemoryDraftStore,
  mergeDraftIntoItems,
} from "../../src/screens/draft";
import { REVIEW_SHELL_HTML } from "../../src/screens/shell";
import { executeTool } from "../../src/tools/execute";
import { TOOL_REGISTRY, toolNames, modelVisibleToolNames } from "../../src/tools";
import { FakeLedgerAdapter } from "../../src/dsor/adapters/fake";
import { DsorDoor } from "../../src/dsor/door";
import type { TenantContext } from "../../src/dsor/port";
import { experienceStore } from "../../src/learning/experience";

const baseItems: ReviewItem[] = [
  {
    id: "exc-1",
    prompt: "Expense <script>alert('x')</script> needs a receipt",
    suggestion: "attach receipt",
    reason: "amount over PKR 10,000",
    status: "pending",
  },
  {
    id: "exc-2",
    prompt: "Missing category for vendor ACME",
    suggestion: "set category",
    reason: "no category on journal",
    status: "pending",
  },
];

function basePayload(items = baseItems): ReviewScreenPayload {
  return {
    period: "2026-11",
    companyName: "Demo Shop",
    canApprove: false,
    items,
  };
}

function makeDoor(): { door: DsorDoor; port: FakeLedgerAdapter } {
  const port = new FakeLedgerAdapter();
  const door = new DsorDoor({ port });
  return { door, port };
}

function memberCtx(
  port: FakeLedgerAdapter,
  userId: string,
  role: TenantContext["role"],
): TenantContext {
  const ctx: TenantContext = {
    companyId: "co-demo-shop",
    userId,
    role,
  };
  port.addMember("co-demo-shop", userId, role);
  return ctx;
}

function renderView(
  payload: ReviewScreenPayload,
  items = payload.items,
): string {
  return renderToStaticMarkup(
    createElement(ReviewScreenView, {
      payload,
      items,
      correcting: null,
      draftValue: "",
      status: "",
      busy: false,
      onAccept: () => {},
      onStartCorrect: () => {},
      onSaveCorrect: () => {},
      onSubmit: () => {},
      onApprove: () => {},
      onDraftValueChange: () => {},
    }),
  );
}

describe("text answer and payload (parity)", () => {
  it("builds a text answer that names every item id", () => {
    const text = buildReviewTextAnswer(basePayload());
    expect(text).toContain("2026-11");
    expect(text).toContain("exc-1");
    expect(text).toContain("exc-2");
    expect(text).toContain("attach receipt");
  });

  it("text answer and payload carry the same items", () => {
    const p = basePayload();
    const text = buildReviewTextAnswer(p);
    for (const item of p.items) {
      expect(text).toContain(item.id);
      expect(p.items.find((i) => i.id === item.id)?.prompt).toBe(item.prompt);
    }
  });

  it("keeps a payload under the 48 KiB budget", () => {
    const bytes = Buffer.byteLength(
      JSON.stringify(serializeScreenPayload(basePayload())),
      "utf8",
    );
    expect(bytes).toBeLessThan(48 * 1024);
  });

  it("throws when a payload would exceed the budget", () => {
    const huge = basePayload([
      { ...baseItems[0]!, prompt: "x".repeat(50 * 1024) },
    ]);
    expect(() => serializeScreenPayload(huge)).toThrow(ScreenPayloadTooLarge);
  });
});

describe("text commands (the other way to work)", () => {
  it("parses accept, correct, submit and approve", () => {
    expect(parseTextReviewCommand("accept exc-1")).toEqual({
      kind: "accept",
      itemId: "exc-1",
    });
    expect(parseTextReviewCommand("correct exc-2: Office supplies")).toEqual({
      kind: "correct",
      itemId: "exc-2",
      value: "Office supplies",
    });
    expect(parseTextReviewCommand("submit review")).toEqual({ kind: "submit" });
    expect(parseTextReviewCommand("approve close")).toEqual({ kind: "approve" });
  });

  it("rejects unknown commands", () => {
    expect(parseTextReviewCommand("delete everything")).toBeNull();
    expect(parseTextReviewCommand("")).toBeNull();
  });
});

describe("draft store (key, merge, isolation)", () => {
  it("keys drafts as org:<companyId>:user:<userId>", () => {
    expect(draftStoreKey("co-a", "u1")).toBe("org:co-a:user:u1");
    expect(draftStoreKey("co-a", "u1")).not.toBe(draftStoreKey("co-a", "u2"));
    expect(draftStoreKey("co-a", "u1")).not.toBe(draftStoreKey("co-b", "u1"));
    expect(() => draftStoreKey("", "u1")).toThrow();
    expect(() => draftStoreKey("co-a", "")).toThrow();
  });

  it("merges an existing draft into live items", () => {
    const draft = applyDecision(
      null,
      "2026-11",
      { itemId: "exc-1", status: "accepted" },
      "now",
    );
    const merged = mergeDraftIntoItems(baseItems, draft, "2026-11");
    expect(merged.find((i) => i.id === "exc-1")?.status).toBe("accepted");
    expect(merged.find((i) => i.id === "exc-2")?.status).toBe("pending");
  });

  it("keeps company A and company B drafts separate in memory", async () => {
    const store = new MemoryDraftStore();
    const keyA = draftStoreKey("co-a", "u1");
    const keyB = draftStoreKey("co-b", "u1");
    await store.put(keyA, {
      period: "2026-11",
      decisions: {
        "exc-1": { itemId: "exc-1", status: "accepted" },
      },
      updatedAt: "t",
    });
    expect(await store.get(keyA)).toBeTruthy();
    expect(await store.get(keyB)).toBeFalsy();
  });
});

describe("hidden tools still check role", () => {
  it("review_open_questions is visible to viewer; save/submit tools are hidden but registered", () => {
    expect(TOOL_REGISTRY.review_open_questions.hidden).toBeFalsy();
    expect(TOOL_REGISTRY.save_review_draft.hidden).toBe(true);
    expect(TOOL_REGISTRY.submit_review.hidden).toBe(true);
    expect(toolNames).toContain("save_review_draft");
    expect(toolNames).toContain("submit_review");
    expect(modelVisibleToolNames()).not.toContain("save_review_draft");
    expect(modelVisibleToolNames()).not.toContain("submit_review");
    expect(modelVisibleToolNames()).toContain("review_open_questions");
  });

  it("a viewer cannot submit (permission denied)", async () => {
    const { door, port } = makeDoor();
    const viewer = memberCtx(port, "user-viewer", "viewer");
    const submit = await executeTool(
      door,
      viewer,
      "submit_review",
      { period: "2026-11", idempotencyKey: "submit-key-1" },
      {},
    );
    expect(submit.ok).toBe(false);
    expect(`${submit.error ?? ""} ${submit.summary ?? ""}`).toMatch(
      /permission|denied|role/i,
    );
  });

  it("viewer may save a draft; owner cannot submit without a draft", async () => {
    const { door, port } = makeDoor();
    const viewer = memberCtx(port, "user-viewer", "viewer");
    const save = await executeTool(
      door,
      viewer,
      "save_review_draft",
      { period: "2026-11", itemId: "exc-1", decision: "accept" },
      {},
    );
    expect(save.ok).toBe(true);

    const owner = memberCtx(port, "user-owner", "owner");
    const ownerSubmit = await executeTool(
      door,
      owner,
      "submit_review",
      { period: "2026-11", idempotencyKey: "submit-key-own" },
      {},
    );
    // Owner may call the tool (role ok) but has no draft of their own.
    expect(ownerSubmit.ok).toBe(false);
    expect(ownerSubmit.error).toMatch(/no draft/i);
  });

  it("review_open_questions works for a viewer and returns text + payload", async () => {
    const { door, port } = makeDoor();
    const viewer = memberCtx(port, "user-viewer", "viewer");
    port.seedTransactions("co-demo-shop", [
      {
        id: "txn-1",
        date: "2026-11-03",
        vendor: "Big Vendor",
        amount: "999999",
        currency: "PKR",
        category: "supplies",
      },
      {
        id: "txn-2",
        date: "2026-11-04",
        vendor: "Small Shop",
        amount: "10",
        currency: "USD",
        category: "supplies",
      },
    ]);
    const result = await executeTool(
      door,
      viewer,
      "review_open_questions",
      { period: "2026-11" },
      {},
    );
    expect(result.ok).toBe(true);
    expect(result.summary).toContain("2026-11");
    const data = result.data as { payload?: ReviewScreenPayload };
    expect(data.payload?.period).toBe("2026-11");
    expect(Array.isArray(data.payload?.items)).toBe(true);
    expect(data.payload?.items.some((i) => i.id === "txn-1")).toBe(true);
    expect(data.payload?.items.some((i) => i.id === "txn-2")).toBe(false);
  });
});

describe("screen HTML and React component (text-only, a11y, phone)", () => {
  it("shell has focus styles, dark mode and a phone-width media query", () => {
    expect(REVIEW_SHELL_HTML).toContain(":focus-visible");
    expect(REVIEW_SHELL_HTML).toContain("prefers-color-scheme");
    expect(REVIEW_SHELL_HTML).toContain("@media (max-width: 480px)");
    expect(REVIEW_SHELL_HTML).toContain('data-screen="review"');
  });

  it("renders prompts as text: HTML in data is escaped, not executed", () => {
    const html = renderView(basePayload());
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("exc-1");
    expect(html).toContain("Demo Shop");
  });

  it("exposes aria labels, live status and keyboard-reachable buttons", () => {
    const html = renderView(basePayload());
    expect(html).toContain('aria-label="Accept item exc-1"');
    expect(html).toContain('aria-label="Correct item exc-1"');
    expect(html).toContain('aria-label="Submit review"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('aria-label="Review items"');
    expect(html).toContain('type="button"');
  });

  it("shows the approve action only when the payload allows it", () => {
    const asViewer = renderView(basePayload());
    expect(asViewer).not.toContain("Approve and close");

    const canApprove = renderView({ ...basePayload(), canApprove: true });
    expect(canApprove).toContain("Approve and close");
  });

  it("interactive ReviewScreen is a function component (bundle entry)", () => {
    expect(typeof ReviewScreen).toBe("function");
  });
});

describe("tool flow: draft then submit (reviewer)", () => {
  it("saves a draft, resumes it, and submits idempotently", async () => {
    const { door, port } = makeDoor();
    const ctx = memberCtx(port, "user-reviewer", "reviewer");
    port.seedTransactions("co-demo-shop", [
      {
        id: "txn-1",
        date: "2026-11-03",
        vendor: "Big Vendor",
        amount: "999999",
        currency: "PKR",
        category: "supplies",
      },
    ]);
    const drafts = new MemoryDraftStore();

    const save = await executeTool(
      door,
      ctx,
      "save_review_draft",
      { period: "2026-11", itemId: "txn-1", decision: "accept" },
      { drafts },
    );
    expect(save.ok).toBe(true);

    const otherKey = draftStoreKey("co-demo-shop", "user-other");
    expect(await drafts.get(otherKey)).toBeFalsy();

    const reopen = await executeTool(
      door,
      ctx,
      "review_open_questions",
      { period: "2026-11" },
      { drafts },
    );
    expect(reopen.ok).toBe(true);
    const data = reopen.data as { payload?: ReviewScreenPayload };
    expect(data.payload?.items.find((i) => i.id === "txn-1")?.status).toBe(
      "accepted",
    );
    expect(data.payload?.draftSavedAt).toBeTruthy();

    const first = await executeTool(
      door,
      ctx,
      "submit_review",
      { period: "2026-11", idempotencyKey: "submit-key-abc" },
      { drafts },
    );
    expect(first.ok).toBe(true);
    expect((first.data as { submitted: boolean }).submitted).toBe(true);

    const again = await executeTool(
      door,
      ctx,
      "submit_review",
      { period: "2026-11", idempotencyKey: "submit-key-abc" },
      { drafts },
    );
    expect(again.ok).toBe(true);
    expect((again.data as { submitted: boolean }).submitted).toBe(false);
  });

  it("refuses submit when there is no draft for the period", async () => {
    const { door, port } = makeDoor();
    const ctx = memberCtx(port, "user-reviewer", "reviewer");
    const result = await executeTool(
      door,
      ctx,
      "submit_review",
      { period: "2026-11", idempotencyKey: "submit-key-xyz" },
      { drafts: new MemoryDraftStore() },
    );
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/no draft/i);
  });

  it("correct without a value is refused", async () => {
    const { door, port } = makeDoor();
    const ctx = memberCtx(port, "user-reviewer", "reviewer");
    const result = await executeTool(
      door,
      ctx,
      "save_review_draft",
      { period: "2026-11", itemId: "txn-1", decision: "correct" },
      {},
    );
    expect(result.ok).toBe(false);
    expect(`${result.error ?? ""}`).toMatch(/correctedValue|correction/i);
  });

  it("a correction needs its reason, and the reason lands in the experience records", async () => {
    const { door, port } = makeDoor();
    const ctx = memberCtx(port, "user-reviewer", "reviewer");
    const drafts = new MemoryDraftStore();

    const noReason = await executeTool(
      door,
      ctx,
      "save_review_draft",
      { period: "2026-09", itemId: "sig-1", decision: "correct", correctedValue: "Utilities" },
      { drafts },
    );
    expect(noReason.ok).toBe(false);
    expect(`${noReason.error ?? ""}`).toMatch(/reason/i);

    const saved = await executeTool(
      door,
      ctx,
      "save_review_draft",
      {
        period: "2026-09",
        itemId: "sig-1",
        decision: "correct",
        correctedValue: "Utilities",
        reason: "the bill is electricity, not supplies",
      },
      { drafts },
    );
    expect(saved.ok).toBe(true);

    const submitted = await executeTool(
      door,
      ctx,
      "submit_review",
      { period: "2026-09", idempotencyKey: "submit-sig-1" },
      { drafts },
    );
    expect(submitted.ok).toBe(true);

    const rows = await experienceStore().list("co-demo-shop");
    const row = rows.find((r) => r.assignmentId === "review:2026-09:sig-1");
    expect(row?.personAction).toEqual({
      accepted: false,
      note: "the bill is electricity, not supplies",
    });

    // A retry with the same key records nothing twice.
    await executeTool(
      door,
      ctx,
      "submit_review",
      { period: "2026-09", idempotencyKey: "submit-sig-1" },
      { drafts },
    );
    const again = (await experienceStore().list("co-demo-shop")).filter(
      (r) => r.assignmentId === "review:2026-09:sig-1",
    );
    expect(again).toHaveLength(1);
  });
});
