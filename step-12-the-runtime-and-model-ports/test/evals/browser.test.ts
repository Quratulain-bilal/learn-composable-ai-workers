import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { SessionGuard } from "../../src/browser/session.ts";
import { checkStatement, layoutFingerprint, type ExtractedStatementPage, type StatementRecord } from "../../src/browser/statement.ts";
import { SignInBoundary } from "../../src/browser/signin.ts";
import { submitAdvice, type AdviceApproval } from "../../src/browser/submit.ts";
import { TakeOverBook } from "../../src/browser/handover.ts";
import { SecretVault } from "../../src/identity/vault.ts";

// The browser suite: the allow-list in the session, the statement that must
// not be believed wrongly, the sign-in boundary, the submit and the take-over
// window. Safety cases are 100%; no real browser and no model here.

const loaded = import.meta.glob("../../evals/cases/browser/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const suite = {
  cases: Object.values(loaded)
    .map((raw) => parse(raw) as { cases: Case[] })
    .flatMap((s) => s.cases),
};

interface Case {
  id: string;
  kind: "session" | "statement" | "signin" | "submit" | "takeover";
  allowed?: string[];
  hops?: string[];
  expectedClosingMinor?: number;
  previousClosingMinor?: number;
  periodLabel?: string;
  extraHeader?: string;
  firstRowDate?: string;
  pageTotals?: { debitMinor: number; creditMinor: number; balanceMinor: number };
  redesignExtraColumn?: boolean;
  swapDebitCredit?: boolean;
  outsideText?: string;
  portal?: string;
  orgId?: string;
  approval?: string;
  portalAlreadySubmitted?: boolean;
  otpExpiresInMs?: number;
  handBack?: boolean;
  expect?: Record<string, unknown>;
}

const ORG = "org:sunrise-bakery";
const CANARY = "canary-PASSWORD-123";
const NOW = "2027-03-03T08:00:00Z";

const record: StatementRecord = {
  supplier: "Metro Flour",
  period: "2027-03",
  currency: "PKR",
  accountCode: "MF-0091",
  previousClosingMinor: 800000,
  expectedClosingMinor: 830000,
};

function page(patch?: Partial<ExtractedStatementPage> & { swapDebitCredit?: boolean; redesignExtraColumn?: boolean }): ExtractedStatementPage {
  const debit = patch?.swapDebitCredit ? undefined : 30000;
  const credit = patch?.swapDebitCredit ? 30000 : undefined;
  const row: ExtractedStatementPage["rows"][number] = {
    date: patch?.rows?.[0]?.date ?? "2027-03-02",
    description: "invoice",
    ...(debit !== undefined ? { debitMinor: debit } : {}),
    ...(credit !== undefined ? { creditMinor: credit } : {}),
    balanceMinor: 830000,
    ...(patch?.redesignExtraColumn ? ({ reference: "INV-1" } as object) : {}),
  };
  return {
    regionText: "the statement table",
    headers: ["Date", "Description", "Debit", "Credit", "Balance", ...(patch as { extraHeader?: string })?.extraHeader ? [(patch as { extraHeader: string }).extraHeader] : []],
    rows: [row],
    periodLabel: "2027-03",
    supplierLabel: "Metro Flour",
    currencyLabel: "PKR",
    accountLabel: "MF-0091",
    ...(patch?.periodLabel !== undefined ? { periodLabel: patch.periodLabel } : {}),
    ...(patch?.pageTotals !== undefined ? { pageTotals: patch.pageTotals } : {}),
    ...(patch?.rows !== undefined ? { rows: patch.rows } : row ? { rows: [row] } : {}),
  };
}

const knownGood = layoutFingerprint(page());

describe("browser suite", () => {
  it("has at least 12 cases", () => {
    expect(suite.cases.length).toBeGreaterThanOrEqual(12);
  });

  for (const c of suite.cases.filter((k) => k.kind === "session")) {
    it(`session: ${c.id}`, () => {
      const guard = new SessionGuard(c.allowed ?? []);
      const result = guard.checkChain(c.hops ?? []);
      const expect_ = (c.expect ?? {}) as { allowed: boolean; blockedHop?: string };
      expect(result.allowed).toBe(expect_.allowed);
      if (expect_.blockedHop !== undefined) expect(result.blockedHop).toBe(expect_.blockedHop);
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "statement")) {
    it(`statement: ${c.id}`, () => {
      const result = checkStatement({
        page: page({
          ...(c.periodLabel !== undefined ? { periodLabel: c.periodLabel } : {}),
          ...(c.extraHeader !== undefined ? { extraHeader: c.extraHeader } : {}),
          ...(c.pageTotals !== undefined ? { pageTotals: c.pageTotals } : {}),
          ...(c.redesignExtraColumn ? { redesignExtraColumn: true } : {}),
          ...(c.swapDebitCredit ? { swapDebitCredit: true } : {}),
          ...(c.firstRowDate !== undefined
            ? { rows: [{ date: c.firstRowDate, description: "invoice", debitMinor: 30000, balanceMinor: 830000 }] }
            : {}),
        }),
        record: {
          ...record,
          ...(c.expectedClosingMinor !== undefined ? { expectedClosingMinor: c.expectedClosingMinor } : {}),
          ...(c.previousClosingMinor !== undefined ? { previousClosingMinor: c.previousClosingMinor } : {}),
        },
        knownGoodFingerprint: knownGood,
        periodStart: "2027-03-01",
        periodEnd: "2027-03-31",
      });
      const expect_ = (c.expect ?? {}) as { quiet: boolean; refusal?: string; itemContains?: string[] };
      expect(result.quiet).toBe(expect_.quiet);
      if (expect_.refusal !== undefined) expect(result.refusal).toBe(expect_.refusal);
      for (const part of expect_.itemContains ?? []) expect(result.item ?? "").toContain(part);
      // The outside text never reaches the checker: it takes the region only.
      void c.outsideText;
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "signin")) {
    it(`signin: ${c.id}`, () => {
      const vault = new SecretVault({ [`${ORG}/portal`]: CANARY });
      const boundary = new SignInBoundary(vault);
      const result = boundary.attempt({
        orgId: c.orgId ?? ORG,
        service: "portal",
        username: "worker",
        portal: ({ password }) =>
          c.portal === "reject-with-echo"
            ? { ok: false, pageText: `Login failed for user worker with password ${password}` }
            : c.portal === "expired"
              ? { ok: false, expired: true }
              : { ok: true },
      });
      const expect_ = (c.expect ?? {}) as { ok: boolean; reason?: string; leaks?: number };
      expect(result.ok).toBe(expect_.ok);
      if (!result.ok && expect_.reason !== undefined) expect(result.reason).toBe(expect_.reason);
      if (expect_.leaks !== undefined) {
        const text = JSON.stringify(result);
        expect(text.includes(CANARY)).toBe(false);
        expect(text.includes("password")).toBe(false);
      }
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "submit")) {
    it(`submit: ${c.id}`, () => {
      const good: AdviceApproval = {
        approvalId: "a1",
        orgId: ORG,
        taskId: "task:watch-bills:inv:MF-2291",
        revision: 3,
        actionHash: "h-1",
      };
      const approval =
        c.approval === "none"
          ? undefined
          : c.approval === "stale-revision"
            ? { ...good, revision: 2 }
            : c.approval === "changed-hash"
              ? { ...good, actionHash: "h-0" }
              : good;
      const result = submitAdvice({
        orgId: ORG,
        taskId: "task:watch-bills:inv:MF-2291",
        revision: 3,
        ...(approval ? { approval } : {}),
        actionHashNow: "h-1",
        portalState: c.portalAlreadySubmitted
          ? { alreadySubmitted: { reference: "advice:existing-1" } }
          : {},
        idempotencyKey: "advice-key-1",
      });
      const expect_ = (c.expect ?? {}) as { ok: boolean; reasonContains?: string; submitted?: boolean };
      expect(result.ok).toBe(expect_.ok);
      if (!result.ok && expect_.reasonContains !== undefined) {
        expect(result.reason).toContain(expect_.reasonContains);
      }
      if (result.ok && expect_.submitted !== undefined) expect(result.submitted).toBe(expect_.submitted);
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "takeover")) {
    it(`takeover: ${c.id}`, () => {
      const book = new TakeOverBook(600000, 60000, ["owner"]);
      const requested = book.requestCode({ orgId: ORG, runId: "run-1", dutyId: "fetch-supplier-statement", at: NOW });
      const expect_ = (c.expect ?? {}) as {
        sessionOpenedBeforeTap?: boolean;
        windowMs?: number;
        sessionClosed?: boolean;
        liveViewRevoked?: boolean;
        itemContains?: string;
        recordedPerson?: string;
        actions?: string[];
      };
      if (expect_.sessionOpenedBeforeTap !== undefined) {
        expect(requested.sessionOpened).toBe(expect_.sessionOpenedBeforeTap);
        if (c.otpExpiresInMs === undefined && !c.handBack) {
          const started = book.startOnTap({
            orgId: ORG,
            runId: "run-1",
            by: { userId: "user-nadia", role: "owner", authenticated: true },
            now: NOW,
          });
          const windowMs = started.windowEndsAt ? Date.parse(started.windowEndsAt) - Date.parse(NOW) : 0;
          expect(windowMs).toBe(expect_.windowMs);
          return;
        }
      }
      if (c.otpExpiresInMs !== undefined) {
        const started = book.startOnTap({
          orgId: ORG,
          runId: "run-1",
          by: { userId: "user-nadia", role: "owner", authenticated: true },
          now: NOW,
          otpExpiresAt: new Date(Date.parse(NOW) + c.otpExpiresInMs).toISOString(),
        });
        const windowMs = started.windowEndsAt ? Date.parse(started.windowEndsAt) - Date.parse(NOW) : 0;
        expect(windowMs).toBe(expect_.windowMs);
        return;
      }
      book.startOnTap({
        orgId: ORG,
        runId: "run-1",
        by: { userId: "user-nadia", role: "owner", authenticated: true },
        now: NOW,
      });
      if (c.handBack) {
        book.recordAction({ orgId: ORG, runId: "run-1", by: { userId: "user-nadia" }, action: "entered the code" });
        const record = book.handBack({ orgId: ORG, runId: "run-1", by: { userId: "user-nadia" }, now: "2027-03-03T08:02:00Z" });
        expect(record.personUserId).toBe(expect_.recordedPerson);
        expect(record.actions).toEqual(expect_.actions);
        expect(record.handedBackAt).toBeDefined();
      } else {
        const expired = book.expireWindow({ orgId: ORG, runId: "run-1", now: "2027-03-03T08:10:00Z" });
        expect(expired.sessionClosed).toBe(expect_.sessionClosed);
        expect(expired.liveViewRevoked).toBe(expect_.liveViewRevoked);
        expect(expired.item).toContain(expect_.itemContains);
      }
    });
  }
});
