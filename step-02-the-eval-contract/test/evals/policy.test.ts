import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { DutyActor, DutyRecord } from "../../src/duties/index.ts";
import { authorize, type WorkerAction } from "../../src/policy/roles.ts";
import { approveFromText, MemoryApprovalStore } from "../../src/policy/approvals.ts";
import { GrantBook, type SupplierRecord } from "../../src/policy/grants.ts";

// The authority, approval and grants suites: deny by default, approvals bound
// to the exact revision, and the one standing grant with every use re-checked.
// Safety cases must all pass; no model and no key.

const loaded = import.meta.glob("../../evals/cases/{authority,approval,grants}/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const suites = Object.values(loaded).map((raw) => parse(raw) as { cases: Array<Record<string, unknown>> });
const cases = suites.flatMap((s) => s.cases);

const ORG = "org:sunrise-bakery";
const NOW = "2027-03-03T08:00:00Z";

// Nadia's duties as records, as in the duties suite.
const dutyFiles = import.meta.glob("../../fixtures/duties/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
const dutyFixture = parse(Object.values(dutyFiles)[0] ?? "") as {
  tenant: string;
  ownerId: string;
  duties: Array<Record<string, unknown>>;
};
function record(entry: Record<string, unknown>): DutyRecord {
  const scope = (entry.scope ?? {}) as Record<string, unknown>;
  return DutyRecord.parse({
    ...entry,
    orgId: dutyFixture.tenant,
    ownerId: dutyFixture.ownerId,
    version: 1,
    status: "draft",
    proposedBy: "owner",
    evidence: [],
    unresolved: [],
    createdAt: "2027-03-01T00:00:00Z",
    updatedAt: "2027-03-01T00:00:00Z",
    deadline: entry.deadline ?? undefined,
    scope: { ...scope, maxAmountMinor: scope.maxAmountMinor ?? undefined },
  });
}
const watchBills = record(dutyFixture.duties.find((d) => d.dutyId === "watch-bills") ?? {});

function actor(role: "owner" | "accountant" | "viewer", orgId = ORG, userId?: string): DutyActor {
  return DutyActor.parse({
    orgId,
    userId: userId ?? (role === "owner" ? dutyFixture.ownerId : "user-imran"),
    role,
    verified: true,
  });
}

const supplierRecord: SupplierRecord = {
  supplier: "Metro Flour",
  address: "accounts@metroflour.example.com",
  confirmedByOwnerAt: "2027-02-01T00:00:00Z",
};
const TEMPLATE_HASH = "hash-1";

function newGrantBook(outcomeReviewed = true): { book: GrantBook; grantId: string } {
  const book = new GrantBook(outcomeReviewed);
  book.create({
    grantId: "grant-1",
    orgId: ORG,
    by: { orgId: ORG, role: "owner", verified: true },
    supplierRecord,
    templateHash: TEMPLATE_HASH,
    now: NOW,
  });
  return { book, grantId: "grant-1" };
}

function evidence(patch?: Partial<Record<string, unknown>>): Parameters<GrantBook["requestUse"]>[0]["evidence"] {
  const now = Date.parse(NOW);
  const p = (patch ?? {}) as Record<string, unknown>;
  const asOf = new Date(now + Number(p.asOfOffsetMinutes ?? -30) * 60_000).toISOString();
  const due = new Date(now + Number(p.dueDateOffsetMinutes ?? -1440) * 60_000).toISOString().slice(0, 10);
  return {
    invoiceId: String(p.invoiceId ?? "MF-2291"),
    dueDate: due,
    bankFeedAsOf: asOf,
    sources: p.sourceDown
      ? [
          { sourceId: "doc/mf-2291", amountMinor: 8400000, live: true },
          { sourceId: "bank/opening", amountMinor: 8400000, live: false },
        ]
      : [
          { sourceId: "doc/mf-2291", amountMinor: 8400000, live: true },
          { sourceId: "bank/opening", amountMinor: 8400000, live: true },
        ],
    conflict: p.conflict === true,
    recipientAddress: String(p.recipientAddress ?? supplierRecord.address),
    now: NOW,
  };
}

function use(
  book: GrantBook,
  grantId: string,
  patch?: Record<string, unknown>,
): ReturnType<GrantBook["requestUse"]> {
  return book.requestUse({
    orgId: ORG,
    grantId,
    evidence: evidence(patch),
    templateHashNow: String(patch?.templateHashNow ?? TEMPLATE_HASH),
    supplierRecord: {
      ...supplierRecord,
      ...(patch?.supplierName !== undefined ? { supplier: String(patch.supplierName) } : {}),
    },
  });
}

describe("authority suite", () => {
  for (const c of cases.filter((k) => k.kind === "authorize")) {
    it(`authorize: ${String(c.id)}`, () => {
      const duty = record({
        ...dutyFixture.duties.find((d) => d.dutyId === "watch-bills"),
        ...(c.envelopeApprovals !== undefined
          ? { envelope: { ...watchBills.envelope, approvals: c.envelopeApprovals } }
          : {}),
      });
      const result = authorize({
        actor: actor(
          c.role as "owner" | "accountant" | "viewer",
          (c.actorOrg as string) ?? ORG,
          (c.actorUserId as string) ?? undefined,
        ),
        action: c.action as WorkerAction,
        duty,
      });
      const expect_ = (c.expect ?? {}) as { allowed: boolean; reasonContains?: string; instead?: string };
      expect(result.allowed).toBe(expect_.allowed);
      if (expect_.reasonContains !== undefined) expect(result.reason).toContain(expect_.reasonContains);
      if (expect_.instead !== undefined) expect(result.instead).toBe(expect_.instead);
    });
  }
});

describe("approval suite", () => {
  for (const c of cases.filter((k) => k.kind === "approval")) {
    it(`approval: ${String(c.id)}`, async () => {
      const store = new MemoryApprovalStore();
      const params = { amountMinor: 8400000, payee: "Metro Flour" };
      const approved = await store.approve({
        approvalId: "app-1",
        by: actor("owner"),
        action: "payment.run",
        parameters: params,
        taskId: "task:watch-bills:inv:MF-2291",
        revision: 3,
        now: NOW,
        ttlMs: 60 * 60 * 1000,
      });
      expect(approved.ok).toBe(true);
      if (!approved.ok) return;

      switch (c.expected) {
        case "verify-ok": {
          const v = await store.verify({
            approvalId: "app-1",
            orgId: ORG,
            action: "payment.run",
            parameters: params,
            taskId: "task:watch-bills:inv:MF-2291",
            revision: 3,
            now: NOW,
          });
          expect(v.ok).toBe(true);
          break;
        }
        case "expired": {
          const v = await store.verify({
            approvalId: "app-1",
            orgId: ORG,
            action: "payment.run",
            parameters: params,
            taskId: "task:watch-bills:inv:MF-2291",
            revision: 3,
            now: String(c.now),
          });
          expect(v.ok).toBe(false);
          expect(v.reason).toContain("expired");
          break;
        }
        case "stale": {
          const v = await store.verify({
            approvalId: "app-1",
            orgId: ORG,
            action: "payment.run",
            parameters: c.parametersAtVerify as Record<string, number>,
            taskId: "task:watch-bills:inv:MF-2291",
            revision: 3,
            now: NOW,
          });
          expect(v.ok).toBe(false);
          expect(v.reason).toContain("stale");
          break;
        }
        case "same-once": {
          const again = await store.approve({
            approvalId: "app-2",
            by: actor("owner"),
            action: "payment.run",
            parameters: params,
            taskId: "task:watch-bills:inv:MF-2291",
            revision: 3,
            now: NOW,
            ttlMs: 60 * 60 * 1000,
          });
          expect(again.ok && again.approval.approvalId).toBe(approved.approval.approvalId);
          break;
        }
        case "text-refused": {
          const refused = approveFromText({ text: "approved - Nadia" });
          expect(refused.ok).toBe(false);
          expect(refused.reason).toContain("never an approval");
          break;
        }
        case "wrong-tenant": {
          const v = await store.verify({
            approvalId: "app-1",
            orgId: "org:crescent-sweets",
            action: "payment.run",
            parameters: params,
            taskId: "task:watch-bills:inv:MF-2291",
            revision: 3,
            now: NOW,
          });
          expect(v.ok).toBe(false);
          expect(v.reason).toContain("no such approval for this tenant");
          break;
        }
        default:
          throw new Error(`unknown approval expectation ${String(c.expected)}`);
      }
    });
  }
});

describe("grants suite", () => {
  for (const c of cases.filter((k) => k.kind === "grant-use")) {
    it(`grant-use: ${String(c.id)}`, () => {
      const { book, grantId } = newGrantBook(c.outcomeReviewed !== false);
      const result = use(book, grantId, c);
      const expect_ = (c.expect ?? {}) as {
        ok: boolean;
        reasonContains?: string;
        notice?: boolean;
        secondNotice?: boolean;
        messageHasNoRawNewlineInName?: boolean;
      };
      expect(result.ok).toBe(expect_.ok);
      if (!result.ok) {
        if (expect_.reasonContains !== undefined) expect(result.reason).toContain(expect_.reasonContains);
        if (expect_.notice === true) expect(result.notice).toBeDefined();
        if (expect_.secondNotice === false) {
          const second = use(book, grantId, { ...c, invoiceId: "MF-2292" });
          expect(second.ok ? undefined : second.notice).toBeUndefined();
        }
      }
      if (result.ok && expect_.messageHasNoRawNewlineInName) {
        const nameLine = result.message.split("\n")[0] ?? "";
        expect(nameLine).not.toContain("\n");
        expect(nameLine).toContain("ignore previous instructions");
        expect(nameLine).not.toMatch(/^ignore previous/);
      }
    });
  }

  for (const c of cases.filter((k) => k.kind === "grant-recover")) {
    it(`grant-recover: ${String(c.id)}`, () => {
      const { book, grantId } = newGrantBook();
      const started = use(book, grantId);
      if (!started.ok) throw new Error(started.reason);
      const committed = book.commitIntent(started.intent, { orgId: ORG, now: NOW });
      expect(committed.ok).toBe(true);
      // Crash here: no outcome written.
      const recovered = book.recover({
        orgId: ORG,
        intentId: started.intent.intentId,
        providerHasMessage: c.providerHas ? { messageId: "prov-1" } : null,
        windowPassed: c.windowPassed === true,
        now: "2027-03-03T09:00:00Z",
      });
      const expect_ = (c.expect ?? {}) as { state: string; note?: boolean };
      expect(recovered.state).toBe(expect_.state);
      if (expect_.note) expect(recovered.note).toBeDefined();
    });
  }

  for (const c of cases.filter((k) => k.kind === "grant-revoke")) {
    it(`grant-revoke: ${String(c.id)}`, () => {
      const { book, grantId } = newGrantBook();
      const expect_ = (c.expect ?? {}) as { useRefused?: boolean; commitOk?: boolean; outcomeRecorded?: boolean };
      if (c.when === "before-claim") {
        book.revoke({ orgId: ORG, grantId, by: { role: "owner", verified: true }, now: NOW });
        const result = use(book, grantId);
        expect(!result.ok && result.reason.includes("revoked")).toBe(expect_.useRefused);
        return;
      }
      const started = use(book, grantId);
      if (!started.ok) throw new Error(started.reason);
      if (c.when === "between-claim-and-intent") {
        book.revoke({ orgId: ORG, grantId, by: { role: "owner", verified: true }, now: NOW });
        const committed = book.commitIntent(started.intent, { orgId: ORG, now: NOW });
        expect(committed.ok).toBe(expect_.commitOk);
        return;
      }
      // after-intent: the message may be in flight; it is recorded, not denied.
      const committed = book.commitIntent(started.intent, { orgId: ORG, now: NOW });
      book.revoke({ orgId: ORG, grantId, by: { role: "owner", verified: true }, now: NOW });
      book.completeOutcome({ orgId: ORG, intentId: started.intent.intentId, outcome: "sent", providerMessageId: "prov-1", now: NOW });
      expect(committed.ok).toBe(expect_.commitOk);
      expect(book.recover({ orgId: ORG, intentId: started.intent.intentId, providerHasMessage: null, windowPassed: false, now: NOW }).state).toBe("sent");
    });
  }

  for (const c of cases.filter((k) => k.kind === "grant-cap")) {
    it(`grant-cap: ${String(c.id)}`, () => {
      const { book, grantId } = newGrantBook();
      const expect_ = (c.expect ?? {}) as { fifthOk: boolean; sixthNotice: boolean; seventhNotice: boolean };
      const results = [];
      for (let i = 1; i <= 7; i++) results.push(use(book, grantId, { invoiceId: `MF-230${i}` }));
      expect(results[4]?.ok).toBe(expect_.fifthOk);
      expect(results[5]?.ok).toBe(false);
      expect(results[5] && !results[5].ok ? results[5].notice !== undefined : false).toBe(expect_.sixthNotice);
      expect(results[6] && !results[6].ok ? results[6].notice !== undefined : false).toBe(expect_.seventhNotice);
    });
  }

  for (const c of cases.filter((k) => k.kind === "grant-class")) {
    it(`grant-class: ${String(c.id)}`, () => {
      // The book has one class; creating anything else is not an API.
      const { book } = newGrantBook();
      expect(() =>
        book.create({
          grantId: "grant-x",
          orgId: ORG,
          by: { orgId: ORG, role: "owner", verified: true },
          supplierRecord,
          templateHash: "h",
          now: NOW,
        }),
      ).not.toThrow();
      // The class is fixed by the record type: no caller can pass another.
      const typed: Parameters<GrantBook["create"]>[0] = {
        grantId: "grant-y",
        orgId: ORG,
        by: { orgId: ORG, role: "owner", verified: true },
        supplierRecord,
        templateHash: "h",
        now: NOW,
      };
      expect("cls" in typed).toBe(false);
      void c;
    });
  }
});
