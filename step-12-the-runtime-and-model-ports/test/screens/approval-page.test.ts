/**
 * Step 22 — approval-token → payload injection (e2e against a real minted
 * token). The page only embeds __LEDGER_REVIEW_PAYLOAD__ after HMAC and
 * expiry pass; a tampered or wrong-secret token never injects data.
 */
import { describe, expect, it } from "vitest";
import {
  approvalPageHtml,
  buildApprovalPayload,
  injectReviewPayload,
  periodFromMatterId,
  tokenFromApprovalUrl,
} from "../../src/screens/approval-page";
import { encodeToken, mintApproval } from "../../src/approval";
import { REVIEW_SHELL_HTML } from "../../src/screens/shell";
import type { ReviewScreenPayload } from "../../src/screens/model";

const SECRET = "approval-page-secret-test-never-commit";

async function liveToken(
  overrides: Partial<{
    matterId: string;
    companyId: string;
    reviewerId: string;
    expiresAt: string;
    secret: string;
  }> = {},
) {
  return mintApproval(overrides.secret ?? SECRET, {
    matterId: overrides.matterId ?? "company:co-demo-shop:close:2026-10",
    companyId: overrides.companyId ?? "co-demo-shop",
    reviewerId: overrides.reviewerId ?? "slice-owner",
    summary: "Approve October close",
    expiresAt:
      overrides.expiresAt ?? new Date(Date.now() + 60_000).toISOString(),
  });
}

function extractPayload(html: string): ReviewScreenPayload | null {
  const m = /window\.__LEDGER_REVIEW_PAYLOAD__=(\{[\s\S]*?\});<\/script>/.exec(
    html,
  );
  if (!m?.[1]) return null;
  return JSON.parse(m[1]) as ReviewScreenPayload;
}

describe("periodFromMatterId", () => {
  it("reads yyyy-mm from a close matter id", () => {
    expect(periodFromMatterId("company:co-x:close:2026-10")).toBe("2026-10");
  });
  it("falls back to the matter id itself", () => {
    expect(periodFromMatterId("matter-ad-hoc")).toBe("matter-ad-hoc");
  });
});

describe("buildApprovalPayload", () => {
  it("fills company and period from the token only", async () => {
    const token = await liveToken();
    const p = buildApprovalPayload(token, "Approve October close");
    expect(p.companyName).toBe("co-demo-shop");
    expect(p.period).toBe("2026-10");
    expect(p.canApprove).toBe(true);
    expect(p.items).toHaveLength(1);
    expect(p.items[0]?.prompt).toBe("Approve October close");
  });
});

describe("tokenFromApprovalUrl", () => {
  it("reads ?token= and /approval/<enc>", () => {
    const q = new URL("https://x.test/approval?token=abc");
    expect(tokenFromApprovalUrl(q)).toBe("abc");
    const path = new URL("https://x.test/approval/abc%2Bdef");
    expect(tokenFromApprovalUrl(path)).toBe("abc+def");
    const bare = new URL("https://x.test/approval");
    expect(tokenFromApprovalUrl(bare)).toBeNull();
  });
});

describe("approvalPageHtml (real minted token → injected payload)", () => {
  it("injects __LEDGER_REVIEW_PAYLOAD__ for a valid live token", async () => {
    const token = await liveToken();
    const encoded = encodeToken(token);
    const result = await approvalPageHtml({
      bundleHtml: REVIEW_SHELL_HTML,
      tokenEncoded: encoded,
      secret: SECRET,
      summary: "Approve October close",
    });
    expect(result.status).toBe(200);
    expect(result.injected).toBe(true);
    expect(result.html).toContain("window.__LEDGER_REVIEW_PAYLOAD__=");
    const payload = extractPayload(result.html);
    expect(payload).not.toBeNull();
    expect(payload?.period).toBe("2026-10");
    expect(payload?.companyName).toBe("co-demo-shop");
    expect(payload?.canApprove).toBe(true);
    expect(payload?.items[0]?.id).toBe(
      "company:co-demo-shop:close:2026-10",
    );
    // Shell chrome still present (same bundle as the MCP App face).
    expect(result.html).toContain('data-screen="review"');
  });

  it("serves the bare shell when there is no token", async () => {
    const result = await approvalPageHtml({
      bundleHtml: REVIEW_SHELL_HTML,
      tokenEncoded: null,
      secret: SECRET,
    });
    expect(result.status).toBe(200);
    expect(result.injected).toBe(false);
    expect(result.html).not.toContain("__LEDGER_REVIEW_PAYLOAD__");
    expect(result.html).toBe(REVIEW_SHELL_HTML);
  });

  it("refuses a tampered token (403, no payload)", async () => {
    const token = await liveToken();
    const tampered = { ...token, expiresAt: "2099-01-01T00:00:00Z" };
    const result = await approvalPageHtml({
      bundleHtml: REVIEW_SHELL_HTML,
      tokenEncoded: encodeToken(tampered),
      secret: SECRET,
    });
    expect(result.status).toBe(403);
    expect(result.injected).toBe(false);
    expect(result.html).not.toContain("__LEDGER_REVIEW_PAYLOAD__");
  });

  it("refuses a token signed with another secret (403, no payload)", async () => {
    const token = await liveToken({ secret: "a-different-secret" });
    const result = await approvalPageHtml({
      bundleHtml: REVIEW_SHELL_HTML,
      tokenEncoded: encodeToken(token),
      secret: SECRET,
    });
    expect(result.status).toBe(403);
    expect(result.injected).toBe(false);
    expect(result.html).not.toContain("__LEDGER_REVIEW_PAYLOAD__");
  });

  it("refuses an expired token (410, no payload)", async () => {
    const token = await liveToken({
      expiresAt: "2020-01-01T00:00:00Z",
    });
    const result = await approvalPageHtml({
      bundleHtml: REVIEW_SHELL_HTML,
      tokenEncoded: encodeToken(token),
      secret: SECRET,
      now: new Date("2026-12-05T00:00:00Z"),
    });
    expect(result.status).toBe(410);
    expect(result.injected).toBe(false);
    expect(result.html).not.toContain("__LEDGER_REVIEW_PAYLOAD__");
  });

  it("rejects unreadable token text (400, no payload)", async () => {
    const result = await approvalPageHtml({
      bundleHtml: REVIEW_SHELL_HTML,
      tokenEncoded: "not-base64-json",
      secret: SECRET,
    });
    expect(result.status).toBe(400);
    expect(result.injected).toBe(false);
  });

  it("refuses when the server secret is missing (500, no payload)", async () => {
    const token = await liveToken();
    const result = await approvalPageHtml({
      bundleHtml: REVIEW_SHELL_HTML,
      tokenEncoded: encodeToken(token),
      secret: "",
    });
    expect(result.status).toBe(500);
    expect(result.injected).toBe(false);
    expect(result.html).not.toContain("__LEDGER_REVIEW_PAYLOAD__");
  });
});

describe("injectReviewPayload safety", () => {
  it("escapes </script> inside payload values", () => {
    const payload: ReviewScreenPayload = {
      period: "2026-10",
      companyName: "co-demo-shop",
      canApprove: false,
      items: [
        {
          id: "x",
          prompt: "evil</script><script>alert(1)</script>",
          suggestion: "s",
          reason: "r",
          status: "pending",
        },
      ],
    };
    const html = injectReviewPayload(REVIEW_SHELL_HTML, payload);
    // Raw breakout must not appear; escaped form is inside the JSON string.
    expect(html).not.toContain("</script><script>alert(1)");
    expect(html).toContain("\\u003c/script>");
    // The assignment still parses as one script tag with valid JSON.
    const extracted = extractPayload(html);
    expect(extracted?.items[0]?.prompt).toContain("</script>");
  });

  it("stays under the 48 KiB payload budget via serializeScreenPayload", async () => {
    const token = await liveToken();
    const p = buildApprovalPayload(token);
    const json = JSON.stringify(p);
    expect(Buffer.byteLength(json, "utf8")).toBeLessThan(48 * 1024);
  });
});
