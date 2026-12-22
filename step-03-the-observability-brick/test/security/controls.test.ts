
import { describe, expect, it } from "vitest";
import { MemoryAuditLog } from "../../src/audit-log.js";
import { AccessReviewSender, buildAccessReview } from "../../src/access-review.js";
import { MemoryRetentionStore, RETENTION_DAYS, runRetentionSweep, sweep } from "../../src/retention.js";

describe("audit log", () => {
  it("is append-only and readable by the company's owner only", () => {
    const log = new MemoryAuditLog();
    log.append({ companyId: "co-a", actorId: "u1", action: "sign_in", detail: "signed in", at: "2026-12-01T00:00:00Z" });
    log.append({ companyId: "co-a", actorId: "u1", action: "role_change", detail: "viewer -> reviewer", at: "2026-12-02T00:00:00Z" });
    log.append({ companyId: "co-b", actorId: "u9", action: "sign_in", detail: "signed in", at: "2026-12-02T00:00:00Z" });

    const rows = log.list("co-a", { companyId: "co-a", role: "owner" });
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.companyId === "co-a")).toBe(true);
    // no update or delete exists on the log
    expect((log as unknown as { delete?: unknown }).delete).toBeUndefined();
    expect((log as unknown as { update?: unknown }).update).toBeUndefined();
  });

  it("refuses a reader from another company and a non-owner", () => {
    const log = new MemoryAuditLog();
    log.append({ companyId: "co-a", actorId: "u1", action: "sign_in", detail: "x" });
    expect(() => log.list("co-a", { companyId: "co-b", role: "owner" })).toThrow("cross-tenant");
    expect(() => log.list("co-a", { companyId: "co-a", role: "viewer" })).toThrow("owner");
    expect(() => log.list("co-a", { companyId: "co-a", role: "reviewer" })).toThrow("owner");
  });
});

describe("access review", () => {
  it("lists only one company's members, sorted, and is sent to its owner", () => {
    const members = [
      { userId: "u2", companyId: "co-a", role: "viewer" as const },
      { userId: "u1", companyId: "co-a", role: "owner" as const },
      { userId: "u9", companyId: "co-b", role: "owner" as const },
    ];
    const review = buildAccessReview("co-a", "2026-12", members, "u1");
    expect(review.rows.map((r) => r.userId)).toEqual(["u1", "u2"]);
    expect(review.rows.some((r) => r.userId === "u9")).toBe(false);
    expect(review.sentTo).toBe("u1");
    const sender = new AccessReviewSender();
    sender.send(review);
    expect(sender.sent).toHaveLength(1);
  });
});

describe("retention", () => {
  const now = Date.parse("2026-12-09T00:00:00Z");
  const day = 24 * 60 * 60 * 1000;

  it("keeps rows within their class period and deletes the expired ones", () => {
    const drafts = [
      { companyId: "co-a", at: new Date(now - 10 * day).toISOString() },
      { companyId: "co-a", at: new Date(now - 40 * day).toISOString() },
    ];
    const r = sweep(drafts, "drafts", now);
    expect(r.kept).toHaveLength(1);
    expect(r.deleted).toHaveLength(1);

    const audit = [{ companyId: "co-a", at: new Date(now - 40 * day).toISOString() }];
    expect(sweep(audit, "audit", now).deleted).toHaveLength(0);
    expect(RETENTION_DAYS["case-records"]).toBeGreaterThan(RETENTION_DAYS.drafts);
  });

  it("the scheduled sweep deletes expired data per class and reports counts", async () => {
    const store = new MemoryRetentionStore();
    store.add("drafts", { companyId: "co-a", at: new Date(now - 40 * day).toISOString() });
    store.add("drafts", { companyId: "co-b", at: new Date(now - 2 * day).toISOString() });
    store.add("usage", { companyId: "co-a", at: new Date(now - 500 * day).toISOString() });
    const report = await runRetentionSweep(store, now);
    expect(report.drafts).toBe(1);
    expect(report.usage).toBe(1);
    expect(store.list("drafts")).toHaveLength(1);
    expect(store.list("drafts")[0]?.companyId).toBe("co-b");
  });

  it("refuses a row with no real date instead of guessing", () => {
    expect(() => sweep([{ companyId: "co-a", at: "not-a-date" }], "usage", now)).toThrow();
  });
});
