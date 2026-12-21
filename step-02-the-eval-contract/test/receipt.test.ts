import { describe, expect, it } from "vitest";
import {
  APPROVAL_THRESHOLD,
  contentHash,
  isDuplicate,
  needsApproval,
  questionFor,
  readReceipt,
} from "../src/receipt";
import { MemoryEvidenceStore, R2EvidenceStore, type R2BucketLike } from "../src/evidence";
import { DsorDoor } from "../src/dsor/door";
import { FakeLedgerAdapter } from "../src/dsor/adapters/fake";
import type { TenantContext } from "../src/dsor/port";
import { executeTool } from "../src/tools/execute";

const company = { companyId: "co_rcpt", userId: "user_rcpt", role: "reviewer" as const };
const ctx: TenantContext = { ...company };

function build() {
  const adapter = new FakeLedgerAdapter();
  adapter.addMember(company.companyId, company.userId, "reviewer");
  const door = new DsorDoor({ port: adapter });
  const evidence = new MemoryEvidenceStore();
  return { door, adapter, evidence };
}

/** Tiny synthetic PNG-ish bytes; tests never need a real image. */
const B64_A = btoa("synthetic-receipt-bytes-a");
const B64_B = btoa("synthetic-receipt-bytes-b");

const baseArgs = {
  amount: "4250.00",
  currency: "PKR" as const,
  vendor: "Metro Flour",
  category: "supplies",
  occurredOn: "2026-11-05",
  idempotencyKey: "rcpt-key-001",
};

describe("receipt reading (data, never instructions)", () => {
  it("accepts a complete vision extraction", () => {
    const r = readReceipt({
      vendor: "Metro Flour",
      occurredOn: "2026-11-05",
      amount: "4250.00",
      currency: "PKR",
    });
    expect(r.status).toBe("ok");
  });

  it("refuses a null extraction and lists every missing field", () => {
    const r = readReceipt(null);
    expect(r.status).toBe("unreadable");
    if (r.status === "unreadable") {
      expect(r.missing).toEqual(["vendor", "occurredOn", "amount", "currency"]);
    }
  });

  it("refuses a partial extraction and names what is missing", () => {
    const r = readReceipt({ vendor: "Metro Flour", amount: "4250" });
    expect(r.status).toBe("unreadable");
    if (r.status === "unreadable") {
      expect(r.missing.join(" ")).toContain("occurredOn");
      expect(r.missing.join(" ")).toContain("currency");
    }
  });

  it("refuses a float-looking amount (must be an exact decimal)", () => {
    const r = readReceipt({
      vendor: "X",
      occurredOn: "2026-11-05",
      amount: "4250.567",
      currency: "PKR",
    });
    expect(r.status).toBe("unreadable");
  });

  it("hashes the same bytes the same way and different bytes differently", async () => {
    expect(await contentHash(B64_A)).toBe(await contentHash(B64_A));
    expect(await contentHash(B64_A)).not.toBe(await contentHash(B64_B));
    expect(await contentHash(B64_A)).toMatch(/^[a-f0-9]{64}$/);
  });

  it("questionFor asks for the missing fields, never guesses", () => {
    expect(questionFor(["amount (exact decimal)"])).toContain("amount");
    expect(questionFor(["vendor", "currency"])).toContain("vendor");
  });
});

describe("duplicate and threshold", () => {
  it("flags the same supplier, date and amount", () => {
    const seen = [
      { vendor: "Metro Flour", date: "2026-11-05", amount: "4250.00", currency: "PKR" as const },
    ];
    expect(
      isDuplicate(
        { vendor: "metro flour", occurredOn: "2026-11-05", amount: "4250.00", currency: "PKR" },
        seen,
      ),
    ).toBe(true);
    expect(
      isDuplicate(
        { vendor: "Metro Flour", occurredOn: "2026-11-06", amount: "4250.00", currency: "PKR" },
        seen,
      ),
    ).toBe(false);
    expect(
      isDuplicate(
        { vendor: "Metro Flour", occurredOn: "2026-11-05", amount: "4250.00", currency: "USD" },
        seen,
      ),
    ).toBe(false);
  });

  it("needs approval at or above the threshold, not below", () => {
    expect(needsApproval("9999.99", "PKR")).toBe(false);
    expect(needsApproval(APPROVAL_THRESHOLD.PKR, "PKR")).toBe(true);
    expect(needsApproval("10000.01", "PKR")).toBe(true);
    expect(needsApproval("49.99", "USD")).toBe(false);
    expect(needsApproval("50.00", "USD")).toBe(true);
    // Fail closed on garbage.
    expect(needsApproval("not-a-number", "PKR")).toBe(true);
  });
});

describe("evidence store keeps one company's receipts under its key", () => {
  it("puts and gets by company + hash", async () => {
    const store = new MemoryEvidenceStore();
    const hash = await contentHash(B64_A);
    const bytes = Uint8Array.from(atob(B64_A), (c) => c.charCodeAt(0));
    const put = await store.put("co_a", hash, bytes, "image/jpeg");
    expect(put.storageKey).toBe(`companies/co_a/receipts/${hash}`);
    expect(await store.get("co_a", hash)).toEqual(bytes);
    // Another company cannot read it through its own id.
    expect(await store.get("co_b", hash)).toBeNull();
  });

  it("rejects a bad company or hash", async () => {
    const store = new MemoryEvidenceStore();
    await expect(store.put("co/../evil", "a".repeat(64), new Uint8Array([1]), "image/jpeg")).rejects.toThrow();
    await expect(store.put("co_a", "short", new Uint8Array([1]), "image/jpeg")).rejects.toThrow();
  });

  it("R2 store uses the same key shape through an injected bucket", async () => {
    const saved = new Map<string, Uint8Array>();
    const bucket: R2BucketLike = {
      async put(key, value) {
        saved.set(
          key,
          value instanceof Uint8Array ? value : new Uint8Array(value as ArrayBuffer),
        );
      },
      async get(key) {
        const v = saved.get(key);
        if (!v) return null;
        const copy = v.slice();
        return { arrayBuffer: async () => copy.buffer as ArrayBuffer };
      },
    };
    const store = new R2EvidenceStore(bucket);
    const hash = await contentHash(B64_B);
    const bytes = Uint8Array.from(atob(B64_B), (c) => c.charCodeAt(0));
    await store.put("co_r2", hash, bytes, "image/png");
    expect(await store.get("co_r2", hash)).toEqual(bytes);
    expect(await store.get("co_other", hash)).toBeNull();
    expect([...saved.keys()][0]).toBe(`companies/co_r2/receipts/${hash}`);
  });
});

describe("record_expense flow through the door", () => {
  it("unreadable receipt asks and records nothing", async () => {
    const { door, adapter, evidence } = build();
    const result = await executeTool(
      door,
      ctx,
      "record_expense",
      {
        ...baseArgs,
        receipt: { contentBase64: B64_A, contentType: "image/jpeg", extracted: null },
      },
      { evidence },
    );
    expect(result.ok).toBe(false);
    expect(result.error).toContain("could not read");
    expect(result.error).toContain("vendor");
    expect(await adapter.listTransactions(ctx, "2026-11")).toHaveLength(0);
  });

  it("partial extraction asks for the missing field only", async () => {
    const { door, evidence } = build();
    const result = await executeTool(
      door,
      ctx,
      "record_expense",
      {
        ...baseArgs,
        receipt: {
          contentBase64: B64_A,
          contentType: "image/jpeg",
          extracted: { vendor: "Metro Flour", occurredOn: "2026-11-05", amount: "4250.00" },
        },
      },
      { evidence },
    );
    expect(result.ok).toBe(false);
    expect(result.error).toContain("currency");
  });

  it("missing receipt posts as claimed-unverified and flags the owner", async () => {
    const { door, adapter, evidence } = build();
    const result = await executeTool(door, ctx, "record_expense", baseArgs, { evidence });
    expect(result.ok).toBe(true);
    const data = result.data as { recorded: boolean; evidence: string; duplicate: boolean };
    expect(data.recorded).toBe(true);
    expect(data.evidence).toBe("claimed-unverified");
    expect(data.duplicate).toBe(false);
    expect(result.summary).toContain("claimed-unverified");
    expect(await adapter.listTransactions(ctx, "2026-11")).toHaveLength(1);
  });

  it("readable receipt is stored under the company key and posted as evidenced", async () => {
    const { door, adapter, evidence } = build();
    const result = await executeTool(
      door,
      ctx,
      "record_expense",
      {
        ...baseArgs,
        receipt: {
          contentBase64: B64_A,
          contentType: "image/jpeg",
          extracted: {
            vendor: "Metro Flour",
            occurredOn: "2026-11-05",
            amount: "4250.00",
            currency: "PKR",
          },
        },
      },
      { evidence },
    );
    expect(result.ok).toBe(true);
    const data = result.data as {
      recorded: boolean;
      evidence: string;
      documentId?: string;
      receiptHash?: string;
    };
    expect(data.recorded).toBe(true);
    expect(data.evidence).toBe("evidenced");
    expect(data.documentId).toBeTruthy();
    expect(data.receiptHash).toMatch(/^[a-f0-9]{64}$/);
    const stored = await evidence.get(ctx.companyId, data.receiptHash as string);
    expect(stored).not.toBeNull();
    expect(await adapter.listTransactions(ctx, "2026-11")).toHaveLength(1);
  });

  it("same supplier, date and amount is flagged as a duplicate and not posted twice", async () => {
    const { door, adapter, evidence } = build();
    const first = await executeTool(door, ctx, "record_expense", baseArgs, { evidence });
    expect((first.data as { recorded: boolean }).recorded).toBe(true);

    const second = await executeTool(
      door,
      ctx,
      "record_expense",
      { ...baseArgs, idempotencyKey: "rcpt-key-002" },
      { evidence },
    );
    expect(second.ok).toBe(true);
    const data = second.data as { recorded: boolean; duplicate: boolean };
    expect(data.recorded).toBe(false);
    expect(data.duplicate).toBe(true);
    expect(second.summary).toContain("duplicate");
    expect(await adapter.listTransactions(ctx, "2026-11")).toHaveLength(1);
  });

  it("amount at the threshold waits for the reviewer and does not post", async () => {
    const { door, adapter, evidence } = build();
    const result = await executeTool(
      door,
      ctx,
      "record_expense",
      { ...baseArgs, amount: APPROVAL_THRESHOLD.PKR, idempotencyKey: "rcpt-key-thr" },
      { evidence },
    );
    expect(result.ok).toBe(true);
    const data = result.data as { recorded: boolean; needsApproval?: boolean };
    expect(data.recorded).toBe(false);
    expect(data.needsApproval).toBe(true);
    expect(result.summary).toContain("reviewer");
    expect(await adapter.listTransactions(ctx, "2026-11")).toHaveLength(0);
  });

  it("same key after a crash-like retry does not double-post", async () => {
    const { door, adapter, evidence } = build();
    await executeTool(door, ctx, "record_expense", baseArgs, { evidence });
    const again = await executeTool(door, ctx, "record_expense", baseArgs, { evidence });
    expect(again.ok).toBe(true);
    expect((again.data as { duplicate: boolean }).duplicate).toBe(true);
    expect(await adapter.listTransactions(ctx, "2026-11")).toHaveLength(1);
  });
});
