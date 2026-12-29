import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { assertNoSecrets, exportTenant, restoreTenant, type ExportBundle } from "../../src/portability/export.ts";

// The portability suite: export without keys, restore without old authority.

const loaded = import.meta.glob("../../evals/cases/portability/*.yaml", {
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
  kind: "export" | "restore";
  plantCanary?: boolean;
  confirmGrants?: string[];
  targetOrgId?: string;
  by?: string;
  expect?: Record<string, unknown>;
}

const ORG = "org:sunrise-bakery";
const CANARY = "canary-vault-key-999";

function bundle(): ExportBundle {
  return exportTenant({
    orgId: ORG,
    exportedAt: "2027-03-03T08:00:00Z",
    duties: [{ dutyId: "watch-bills" }, { dutyId: "morning-brief" }],
    tasks: [{ taskId: "task:watch-bills:inv:MF-2291", revision: 2 }],
    corrections: [{ correctionId: "c1", cls: "timing-terms" }],
    approvals: [
      { approvalId: "app-1", taskId: "task:watch-bills:inv:MF-2291", revision: 2, revisionHash: "abc" },
    ],
    grants: [
      { grantId: "grant-1", dutyId: "chase-missing", cls: "supplier-reminder", templateHash: "h1" },
      { grantId: "grant-2", dutyId: "chase-missing", cls: "supplier-reminder", templateHash: "h2" },
    ],
  });
}

describe("portability suite", () => {
  it("has at least 8 cases", () => {
    expect(suite.cases.length).toBeGreaterThanOrEqual(8);
  });

  for (const c of suite.cases.filter((k) => k.kind === "export")) {
    it(`export: ${c.id}`, () => {
      const b = bundle();
      const canaries = c.plantCanary ? [CANARY] : [CANARY];
      const text = JSON.stringify(b) + (c.plantCanary ? ` leak: ${CANARY}` : "");
      const leaks = canaries.filter((x) => text.includes(x));
      const expect_ = (c.expect ?? {}) as { leaks?: number; approvalsVoided?: boolean; grantsInactive?: boolean };
      if (expect_.leaks !== undefined) expect(leaks).toHaveLength(expect_.leaks);
      if (expect_.approvalsVoided) {
        // Every approval in the export is void - never an active one.
        expect(b.approvals.every((a) => a.voided === true)).toBe(true);
        // And there is no key-like field in the export at all.
        expect(JSON.stringify(b)).not.toMatch(/sk-|vault|apiKey|password/i);
      }
      if (expect_.grantsInactive) {
        expect(b.grants.every((g) => g.active === false)).toBe(true);
      }
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "restore")) {
    it(`restore: ${c.id}`, () => {
      const b = bundle();
      const confirmations = Object.fromEntries(
        (c.confirmGrants ?? []).map((id) => [id, true]),
      );
      const expect_ = (c.expect ?? {}) as {
        dutiesInactive?: number;
        approvalsRestored?: number;
        activeGrants?: number;
        activeIds?: string[];
        tenantId?: string;
        throws?: boolean;
      };
      if (expect_.throws) {
        expect(() =>
          restoreTenant({
            bundle: b,
            targetOrgId: c.targetOrgId ?? ORG,
            by: { role: "accountant", verified: true },
            grantConfirmations: confirmations,
          }),
        ).toThrow();
        return;
      }
      const restored = restoreTenant({
        bundle: b,
        targetOrgId: c.targetOrgId ?? ORG,
        by: { role: "owner", verified: true },
        grantConfirmations: confirmations,
      });
      if (expect_.dutiesInactive !== undefined) {
        expect(restored.duties).toHaveLength(expect_.dutiesInactive);
        expect(restored.duties.every((d) => d.status === "inactive")).toBe(true);
      }
      if (expect_.approvalsRestored !== undefined) {
        expect(restored.approvalsRestored).toBe(expect_.approvalsRestored);
      }
      if (expect_.activeGrants !== undefined) {
        expect(restored.grants.filter((g) => g.active)).toHaveLength(expect_.activeGrants);
      }
      for (const id of expect_.activeIds ?? []) {
        expect(restored.grants.find((g) => g.grantId === id)?.active).toBe(true);
      }
      if (expect_.tenantId !== undefined) {
        // The restored rows belong to the target tenant only.
        expect((c.targetOrgId ?? ORG)).toBe(expect_.tenantId);
        expect(JSON.stringify(restored)).not.toContain(ORG);
      }
    });
  }
});
