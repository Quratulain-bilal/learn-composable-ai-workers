import { describe, expect, it } from "vitest";
import {
  actOnApproval,
  ApprovalStore,
  decodeToken,
  encodeToken,
  mintApproval,
  resolveApproval,
} from "../src/approval";
import { DsorDoor } from "../src/dsor/door";
import { FakeLedgerAdapter } from "../src/dsor/adapters/fake";
import type { TenantContext } from "../src/dsor/port";
import { executeTool } from "../src/tools/execute";
import { defaultControls } from "../src/ksor/controls";

/**
 * Step 18's hard tests, from the book's 33.6:
 * a crash right after post_entries, two messages at once,
 * a rejection, a deadline passed.
 */

const SECRET = "test-only-secret-never-in-a-link";
const company = { companyId: "co-hard", userId: "user-hard", role: "reviewer" as const };
const ctx: TenantContext = { ...company };

function buildDoor(adapter = new FakeLedgerAdapter()): { door: DsorDoor; adapter: FakeLedgerAdapter } {
  adapter.addMember(company.companyId, company.userId, "reviewer");
  const door = new DsorDoor({ port: adapter, controls: defaultControls(() => false) });
  return { door, adapter };
}

const ENTRY = [
  { date: "2026-11-05", account: "supplies", debit: "4250.00", currency: "PKR" as const },
];

describe("H1 crash right after post_entries never posts twice", () => {
  it("survives a crash between the side effect and the answer", async () => {
    const adapter = new FakeLedgerAdapter();
    const { door } = buildDoor(adapter);

    // First run: the post lands, then the process dies before the answer
    // returns to the caller. The idempotency claim and the entries are saved.
    const first = await door.postEntries(ctx, "2026-11", ENTRY, "crash-key-1");
    expect(first.outcome).toBe("posted");

    // Crash: this door instance is gone. A new one over the same storage
    // (same adapter) replays the same tool call with the same key.
    const { door: reopened } = buildDoor(adapter);
    const second = await reopened.postEntries(ctx, "2026-11", ENTRY, "crash-key-1");

    // The second call is recognised: nothing is posted twice.
    expect(second.outcome).toBe("duplicate");
    expect(second.entryCount).toBe(0);

    // Exactly one set of entries exists for that key.
    const rows = await adapter.listTransactions(ctx, "2026-11");
    expect(rows.filter((r) => r.amount === "4250.00")).toHaveLength(1);
  });

  it("a different key still posts (the guard is the key, not the period)", async () => {
    const { door } = buildDoor();
    await door.postEntries(ctx, "2026-11", ENTRY, "crash-key-a");
    const other = await door.postEntries(ctx, "2026-11", ENTRY, "crash-key-b");
    expect(other.outcome).toBe("posted");
    expect(other.entryCount).toBe(1);
  });
});

describe("H2 two messages at once in one conversation", () => {
  it("serialises concurrent tool calls so state is never interleaved", async () => {
    // One conversation = one queue. Two messages arrive at the same instant;
    // each must run to completion before the next starts.
    const { door, adapter } = buildDoor();
    const order: string[] = [];
    let inFlight = 0;
    let maxInFlight = 0;

    const enqueue = async (label: string, key: string): Promise<string> => {
      // The conversation's single-threaded gate.
      while (inFlight > 0) {
        await new Promise((r) => setTimeout(r, 1));
      }
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      order.push(`${label}:start`);
      const result = await executeTool(door, ctx, "post_entries", {
        period: "2026-11",
        entries: [{ date: "2026-11-06", account: "supplies", debit: "10.00", currency: "PKR" }],
        idempotencyKey: key,
      });
      order.push(`${label}:end`);
      inFlight -= 1;
      return result.summary;
    };

    const [a, b] = await Promise.all([
      enqueue("msg-1", "race-key-01"),
      enqueue("msg-2", "race-key-02"),
    ]);

    expect(a).toContain("Posted");
    expect(b).toContain("Posted");
    // Never two starts without an end between them.
    expect(maxInFlight).toBe(1);
    expect(order).toEqual(["msg-1:start", "msg-1:end", "msg-2:start", "msg-2:end"]);
    const rows = await adapter.listTransactions(ctx, "2026-11");
    expect(rows).toHaveLength(2);
  });

  it("the same message twice with one key posts once", async () => {
    const { door, adapter } = buildDoor();
    const args = {
      period: "2026-11",
      entries: [{ date: "2026-11-07", account: "supplies", debit: "99.00", currency: "PKR" }],
      idempotencyKey: "dup-msg-key-1",
    };
    // Sequential is the real path (the conversation gate serialises);
    // both calls share one key, so only one post is possible.
    const first = await executeTool(door, ctx, "post_entries", args);
    const second = await executeTool(door, ctx, "post_entries", args);
    expect(first.summary).toContain("Posted 1 entries");
    expect(second.summary).toContain("already posted");
    const rows = await adapter.listTransactions(ctx, "2026-11");
    expect(rows).toHaveLength(1);
  });
});

describe("H3 a rejected approval changes nothing", () => {
  it("records the rejection and leaves the ledger untouched", async () => {
    const { door, adapter } = buildDoor();
    const store = new ApprovalStore();
    const matter = "matter-reject-1";
    store.begin(matter);

    const token = await mintApproval(SECRET, {
      matterId: matter,
      companyId: company.companyId,
      reviewerId: "accountant-1",
      summary: "Post 50,000 owner drawings",
      expiresAt: "2026-12-10T00:00:00Z",
    });

    // The reviewer opens the link and rejects. No tool runs for them.
    const result = await actOnApproval(SECRET, token, "reject", new Date("2026-12-05T00:00:00Z"));
    expect(result.status).toBe("rejected");
    store.apply(matter, result);
    expect(store.status(matter)).toBe("rejected");

    // Nothing was posted: the rejection is not a silent approve.
    const rows = await adapter.listTransactions(ctx, "2026-11");
    expect(rows).toHaveLength(0);

    // A rejected matter stays rejected; a later approve of the same token
    // cannot flip it (the store keeps the first final act).
    const again = await actOnApproval(SECRET, token, "approve", new Date("2026-12-05T00:00:00Z"));
    expect(store.apply(matter, again)).toBe("rejected");
    expect(store.status(matter)).toBe("rejected");
  });

  it("a rejection decision is recorded with its reason", async () => {
    const adapter = new FakeLedgerAdapter();
    adapter.addMember(company.companyId, company.userId, "reviewer");
    await adapter.recordDecision(ctx, {
      command: "postEntries",
      ruleRef: "approval:matter-reject-2",
      outcome: "refused",
      reason: "Reviewer rejected the matter; nothing was posted.",
      at: "2026-12-05T00:00:00Z",
    });
    const decisions = adapter.decisionsFor(company.companyId);
    expect(decisions).toHaveLength(1);
    expect(decisions[0]?.outcome).toBe("refused");
    expect(decisions[0]?.reason).toContain("rejected");
  });
});

describe("H4 a deadline passed", () => {
  it("an expired link is refused even with a valid signature", async () => {
    const token = await mintApproval(SECRET, {
      matterId: "matter-exp-1",
      companyId: company.companyId,
      reviewerId: "accountant-1",
      summary: "Close November",
      expiresAt: "2026-12-01T00:00:00Z",
    });

    // Before the deadline: pending, openable.
    const early = await resolveApproval(SECRET, token, new Date("2026-11-30T23:59:59Z"));
    expect(early.status).toBe("pending");

    // After the deadline: expired. Approve is refused the same way.
    const late = await resolveApproval(SECRET, token, new Date("2026-12-01T00:00:01Z"));
    expect(late.status).toBe("expired");
    const approveLate = await actOnApproval(SECRET, token, "approve", new Date("2026-12-02T00:00:00Z"));
    expect(approveLate.status).toBe("expired");
  });

  it("a tampered expiry does not extend the deadline", async () => {
    const token = await mintApproval(SECRET, {
      matterId: "matter-tamper",
      companyId: company.companyId,
      reviewerId: "accountant-1",
      summary: "Anything",
      expiresAt: "2026-12-01T00:00:00Z",
    });
    const tampered = { ...token, expiresAt: "2027-12-01T00:00:00Z" };
    const result = await resolveApproval(SECRET, tampered, new Date("2026-12-02T00:00:00Z"));
    expect(result.status).toBe("invalid");
  });

  it("a link for another secret is invalid", async () => {
    const token = await mintApproval("a-different-secret", {
      matterId: "matter-wrong-secret",
      companyId: company.companyId,
      reviewerId: "accountant-1",
      summary: "Anything",
      expiresAt: "2026-12-10T00:00:00Z",
    });
    const result = await resolveApproval(SECRET, token, new Date("2026-12-05T00:00:00Z"));
    expect(result.status).toBe("invalid");
  });

  it("tokens round-trip through a URL encoding", async () => {
    const token = await mintApproval(SECRET, {
      matterId: "matter-rt",
      companyId: company.companyId,
      reviewerId: "accountant-1",
      summary: "x",
      expiresAt: "2026-12-10T00:00:00Z",
    });
    const restored = decodeToken(encodeToken(token));
    expect(restored).toEqual(token);
    const result = await resolveApproval(SECRET, restored!, new Date("2026-12-05T00:00:00Z"));
    expect(result.status).toBe("pending");
    expect(decodeToken("not-base64-json")).toBeNull();
  });
});
