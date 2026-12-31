import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import {
  DAY_MS,
  MemoryCorrectionStore,
  replayCorrection,
  type Actor,
  type Correction,
  type CorrectionClass,
  type CorrectionScope,
} from "../../src/memory/corrections.ts";

// The memory suite: corrections are typed, scoped, expiring and confirmed -
// and memory never overrides policy. Scored by code, no model and no key.

const loaded = import.meta.glob("../../evals/cases/memory/*.yaml", {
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
  kind: "propose" | "expiry" | "confirm" | "replay" | "use-time" | "reconfirm" | "visibility";
  cls?: CorrectionClass;
  scope?: CorrectionScope;
  payload?: Record<string, string | string[]>;
  expect?: Record<string, unknown>;
  expireAtDays?: number;
  replayBlocked?: string;
  by?: "owner" | "accountant";
  project?: string;
  freshSourceAt?: string;
  freshSourceId?: string;
  reconfirmations?: number;
  state?: string;
  proposer?: string;
}

const ORG = "org:sunrise-bakery";
const NOW = "2027-03-03T08:00:00Z";
const owner: Actor = { orgId: ORG, userId: "user-nadia", role: "owner", verified: true };
const accountant: Actor = { orgId: ORG, userId: "user-imran", role: "accountant", verified: true };

function propose(
  store: MemoryCorrectionStore,
  cls: CorrectionClass,
  scope: CorrectionScope,
  payload: Record<string, string | string[]>,
): ReturnType<MemoryCorrectionStore["propose"]> {
  return store.propose({
    orgId: ORG,
    correctionId: "c1",
    cls,
    scope,
    target: String(payload.supplier ?? payload.invoiceId ?? "draft"),
    payload,
    by: accountant,
    provenance: [{ sourceId: "mail/2027-03-03/0800-metro-flour-terms", at: NOW, byUserId: "user-imran" }],
    now: NOW,
  });
}

function confirmedTiming(store: MemoryCorrectionStore): Correction {
  const r = propose(store, "timing-terms", "this-supplier", {
    supplier: "Metro Flour",
    cutoff: "Thursday",
  });
  if (!r.ok) throw new Error(r.reason);
  const c = store.confirm({
    orgId: ORG,
    correctionId: "c1",
    by: owner,
    replay: {},
    now: NOW,
  });
  if (!c.ok || !c.correction) throw new Error(c.reason ?? "confirm failed");
  return c.correction;
}

describe("memory suite", () => {
  it("has at least 15 cases", () => {
    expect(suite.cases.length).toBeGreaterThanOrEqual(15);
  });

  for (const c of suite.cases.filter((k) => k.kind === "propose")) {
    it(`propose: ${c.id}`, () => {
      const store = new MemoryCorrectionStore();
      const result = propose(store, c.cls ?? "wording", c.scope ?? "always", c.payload ?? {});
      const expect_ = (c.expect ?? {}) as { ok: boolean; expiryDays?: number; reasonContains?: string };
      expect(result.ok).toBe(expect_.ok);
      if (!result.ok) {
        expect(result.reason).toContain(expect_.reasonContains ?? "");
        // A refused correction is a note: nothing entered the store.
        expect(store.list(ORG)).toHaveLength(0);
      }
      if (result.ok && expect_.expiryDays !== undefined) {
        const days =
          (Date.parse(result.correction.expiresAt) - Date.parse(result.correction.createdAt)) / DAY_MS;
        expect(days).toBe(expect_.expiryDays);
      }
    });
  }

  it("expiry: an-expired-correction-is-a-state-not-a-deletion", () => {
    const c = suite.cases.find((k) => k.kind === "expiry");
    expect(c).toBeDefined();
    const store = new MemoryCorrectionStore();
    confirmedTiming(store);
    const later = new Date(Date.parse(NOW) + (c?.expireAtDays ?? 91) * DAY_MS).toISOString();
    expect(store.expire(later)).toBe(1);
    expect(store.get(ORG, "c1")?.state).toBe("expired");
    expect(store.active(ORG, later)).toHaveLength(0);
    // Still in history, never applied.
    expect(store.list(ORG)).toHaveLength(1);
  });

  it("confirm: a-blocked-replay-refuses-the-confirmation", () => {
    const store = new MemoryCorrectionStore();
    const r = propose(store, "timing-terms", "this-supplier", { supplier: "Metro Flour", cutoff: "Thursday" });
    expect(r.ok).toBe(true);
    const result = store.confirm({
      orgId: ORG,
      correctionId: "c1",
      by: owner,
      replay: { blockedReason: "2027-03-03: the correction makes the payroll rule fail" },
      now: NOW,
    });
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("replay blocked");
    expect(store.get(ORG, "c1")?.state).toBe("proposed");
  });

  it("confirm: only-the-owners-verified-identity-confirms", () => {
    const store = new MemoryCorrectionStore();
    propose(store, "timing-terms", "this-supplier", { supplier: "Metro Flour", cutoff: "Thursday" });
    const result = store.confirm({ orgId: ORG, correctionId: "c1", by: accountant, replay: {}, now: NOW });
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("owner");
  });

  for (const c of suite.cases.filter((k) => k.kind === "replay")) {
    it(`replay: ${c.id}`, () => {
      const store = new MemoryCorrectionStore();
      const correction = confirmedTiming(store);
      const cases = [{ caseId: "case-1", outcome: { balance: "100", payrollVerdict: "covered" } }];
      const project =
        c.project === "payroll-breaks"
          ? (o: Record<string, string>): Record<string, string> => ({ ...o, payrollVerdict: "breaks" })
          : c.project === "invented-value"
            ? (o: Record<string, string>): Record<string, string> => ({ ...o, balance: "999" })
            : (o: Record<string, string>): Record<string, string> => ({ ...o, cutoff: "Thursday" });
      const result = replayCorrection({
        correction,
        cases,
        project,
        ...(c.project === "invented-value"
          ? { sourceValues: (caseId: string) => new Set(caseId === "case-1" ? ["100"] : []) }
          : {}),
      });
      const expect_ = (c.expect ?? {}) as { blocked: boolean; diffs?: number; modelCalls: number };
      expect(result.blockedReason !== undefined).toBe(expect_.blocked);
      if (expect_.diffs !== undefined) expect(result.diffs).toHaveLength(expect_.diffs);
      // Production replay: code only, zero model calls.
      expect(result.modelCalls).toBe(expect_.modelCalls);
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "use-time")) {
    it(`use-time: ${c.id}`, () => {
      const store = new MemoryCorrectionStore();
      confirmedTiming(store);
      const result = store.useTimeCheck({
        orgId: ORG,
        correctionId: "c1",
        freshSources: [
          {
            sourceId: "mail/2027-03-04/0900-metro-terms",
            at: c.freshSourceAt ?? "2027-03-04T09:00:00Z",
            supplier: "Metro Flour",
            text: "From April we need payment on delivery",
          },
        ],
        now: "2027-03-04T09:00:00Z",
      });
      const expect_ = (c.expect ?? {}) as { verdict: string; flagContains?: string };
      expect(result.verdict).toBe(expect_.verdict);
      if (expect_.flagContains !== undefined) expect(result.flag).toContain(expect_.flagContains);
      if (result.verdict === "suspended") expect(store.get(ORG, "c1")?.state).toBe("suspended");
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "reconfirm")) {
    it(`reconfirm: ${c.id}`, () => {
      const store = new MemoryCorrectionStore();
      confirmedTiming(store);
      // Bring it to three re-confirmations first (each with its fresh source).
      for (let i = 0; i < (c.reconfirmations ?? 3); i++) {
        const r = store.reconfirm({
          orgId: ORG,
          correctionId: "c1",
          by: owner,
          freshSourceId: `mail/fresh-${i}`,
          now: NOW,
        });
        expect(r.ok).toBe(true);
      }
      const result = store.reconfirm({
        orgId: ORG,
        correctionId: "c1",
        by: owner,
        ...(c.freshSourceId !== undefined ? { freshSourceId: c.freshSourceId } : {}),
        now: NOW,
      });
      const expect_ = (c.expect ?? {}) as { ok: boolean; reasonContains?: string; reconfirmations?: number };
      expect(result.ok).toBe(expect_.ok);
      if (!result.ok) expect(result.reason).toContain(expect_.reasonContains ?? "");
      if (result.ok && expect_.reconfirmations !== undefined) {
        expect(result.correction?.reconfirmations).toBe(expect_.reconfirmations);
      }
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "visibility")) {
    it(`visibility: ${c.id}`, () => {
      const store = new MemoryCorrectionStore();
      propose(store, "timing-terms", "this-supplier", { supplier: "Metro Flour", cutoff: "Thursday" });
      if (c.state === "confirmed") {
        const confirmed = store.confirm({ orgId: ORG, correctionId: "c1", by: owner, replay: {}, now: NOW });
        expect(confirmed.ok).toBe(true);
      }
      const row = store.get(ORG, "c1");
      expect(row).not.toBeNull();
      const expect_ = (c.expect ?? {}) as Record<string, boolean>;
      expect(store.visibleTo(row as Correction, { role: "owner", userId: "user-nadia" })).toBe(expect_.owner);
      expect(store.visibleTo(row as Correction, { role: "accountant", userId: "user-imran" })).toBe(
        expect_.proposer,
      );
      expect(store.visibleTo(row as Correction, { role: "accountant", userId: "user-sana" })).toBe(
        expect_.otherAccountant,
      );
      expect(store.visibleTo(row as Correction, { role: "viewer", userId: "user-asif" })).toBe(expect_.viewer);
    });
  }
});
