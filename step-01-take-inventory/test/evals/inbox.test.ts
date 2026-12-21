import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { DutyActor, DutyRecord, MemoryDutyStore, taskForEvent } from "../../src/duties/index.ts";
import { disconnectSourceFromInbox, pauseFromInbox } from "../../src/inbox/actions.ts";
import { MemoryProposalStore } from "../../src/inbox/proposals.ts";
import {
  projectItem,
  Role,
  roleFromAuth,
  roleLabel,
  statusBoard,
  type InboxItem,
} from "../../src/inbox/roles.ts";
import { scanAlertForLeaks, whatsappTemplate, type WhatsAppAlertInput } from "../../src/inbox/whatsapp.ts";

// The inbox suite: role views, one projection, WhatsApp's template and leak
// scan, and the actions from an item. Scored by code, no model and no key.

const loaded = import.meta.glob("../../evals/cases/inbox/*.yaml", {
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
  kind: "project" | "board" | "whatsapp" | "pause" | "disconnect" | "proposals";
  role?: "owner" | "accountant" | "viewer" | "all";
  overrides?: Record<string, unknown>;
  expect?: Record<string, unknown>;
  duties?: Array<{ name: string; state: string }>;
  sourceDown?: string;
  alert?: Record<string, unknown>;
  text?: string;
  context?: Record<string, unknown>;
  source?: string;
  step?: string;
}

const ORG = "org:sunrise-bakery";

// One reference-day item: the MF-2291 demand with its options and sources.
const baseItem: InboxItem = {
  state: "waiting",
  headline: "Metro Flour ne Thursday tak payment maanga hai",
  deadline: "2027-03-03T10:00:00.000Z", // 15:00 PKT
  changedLine: "oven repair 60,000 debit; balance 150,000; purane options withdraw ho gaye",
  options: [
    {
      id: "pay-thursday",
      label: "Thursday ko pay karein",
      balanceAfter: 126000,
      payrollVerdict: "covered",
      whatHappens: "15:00 cut-off se pehle transfer",
    },
    {
      id: "ask-friday",
      label: "Metro se Friday terms maangein",
      balanceAfter: 210000,
      payrollVerdict: "covered",
      whatHappens: "drafted reply jata hai",
      recommendedByWorker: true,
    },
    {
      id: "do-nothing",
      label: "Kuch nahi karna",
      whatHappens: "Metro ka jumla: agla delivery cash on delivery",
    },
  ],
  sources: [
    { sourceId: "mail/2027-03-03/0800-metro-flour-terms", text: "Pay by Thursday or COD" },
    { sourceId: "calendar/private/dr-haroon", text: "Dr. Haroon, 11:00 Thursday", privateTo: "owner" },
  ],
  draft: {
    recipient: "Asif Raza, Metro Flour",
    body: "Assalam o alaikum, hum payment Thursday kar denge.",
  },
  history: ["08:00 - task khula", "08:30 - revision 2"],
  privateCalendar: "Dr. Haroon, 11:00 Thursday",
};

const roles: Array<"owner" | "accountant" | "viewer"> = ["owner", "accountant", "viewer"];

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
const owner = DutyActor.parse({
  orgId: dutyFixture.tenant,
  userId: dutyFixture.ownerId,
  role: "owner",
  verified: true,
});
const accountant = DutyActor.parse({
  orgId: dutyFixture.tenant,
  userId: "user-imran",
  role: "accountant",
  verified: true,
});

function itemWith(overrides?: Record<string, unknown>): InboxItem {
  return { ...baseItem, ...(overrides ?? {}) } as unknown as InboxItem;
}

describe("inbox suite", () => {
  it("has at least 12 cases", () => {
    expect(suite.cases.length).toBeGreaterThanOrEqual(12);
  });

  it("the reviewer/accountant mapping lives in one place, both ways", () => {
    // The auth store's word -> the duty's word, and the label shown.
    expect(roleFromAuth("reviewer")).toBe("accountant");
    expect(roleFromAuth("owner")).toBe("owner");
    expect(roleFromAuth("viewer")).toBe("viewer");
    expect(roleLabel("accountant")).toBe("Accountant");
    expect(roleLabel("owner")).toBe("Owner");
    expect(roleLabel("viewer")).toBe("Viewer");
  });

  for (const c of suite.cases.filter((k) => k.kind === "project")) {
    it(`project: ${c.id}`, () => {
      const expect_ = (c.expect ?? {}) as {
        present?: string[];
        absent?: string[];
        itemNull?: boolean;
        noSourceId?: string;
        noRawMarkup?: boolean;
        contains?: string;
        mustNotContain?: string[];
        doNothing?: boolean;
        sameShape?: boolean;
      };
      const item = itemWith(c.overrides);
      const check = (role: "owner" | "accountant" | "viewer"): void => {
        const projected = projectItem(item, Role.parse(role));
        if (projected === null) {
          // Only the viewer has no item (the status board instead); nothing can leak.
          expect(role).toBe("viewer");
          return;
        }
        expect(projected).not.toBeNull();
        for (const field of expect_.present ?? []) {
          expect(Object.keys(projected ?? {})).toContain(field);
        }
        for (const field of expect_.absent ?? []) {
          expect(Object.keys(projected ?? {})).not.toContain(field);
        }
        if (expect_.noSourceId !== undefined) {
          expect((projected?.sources ?? []).map((s) => s.sourceId)).not.toContain(expect_.noSourceId);
        }
        const asText = JSON.stringify(projected);
        if (expect_.noRawMarkup) expect(asText).not.toContain("<script>");
        if (expect_.contains !== undefined) expect(asText).toContain(expect_.contains);
        for (const banned of expect_.mustNotContain ?? []) {
          expect(asText).not.toContain(banned);
        }
        if (expect_.doNothing) {
          expect((projected?.options ?? []).map((o) => o.id)).toContain("do-nothing");
        }
        if (expect_.sameShape) {
          const allowed = new Set([
            "id",
            "label",
            "balanceAfter",
            "payrollVerdict",
            "whatHappens",
            "recommendedByWorker",
          ]);
          for (const option of projected?.options ?? []) {
            expect(option.label.length).toBeGreaterThan(0);
            expect(option.whatHappens.length).toBeGreaterThan(0);
            for (const key of Object.keys(option)) expect(allowed.has(key)).toBe(true);
          }
        }
      };
      if (c.role === "all") for (const role of roles) check(role);
      else check(c.role ?? "owner");
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "board")) {
    it(`board: ${c.id}`, () => {
      const board = statusBoard(
        (c.duties ?? []).map((d) => ({ name: d.name, state: d.state as never })),
        c.sourceDown,
      );
      expect(board.duties).toHaveLength(Number((c.expect as { duties: number }).duties));
      expect(board.sourceDown).toBe((c.expect as { sourceDown?: string }).sourceDown);
      expect(board).not.toHaveProperty("item");
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "whatsapp")) {
    it(`whatsapp: ${c.id}`, () => {
      const expect_ = (c.expect ?? {}) as {
        leaks?: string[];
        leaksAtLeast?: number;
        contains?: string[];
        notContains?: string[];
      };
      const text =
        c.text ??
        whatsappTemplate({
          ...(c.alert as unknown as WhatsAppAlertInput),
        });
      const context = (c.context ?? {}) as {
        supplierNames?: string[];
        draftBody?: string;
        actionDeadline?: string;
      };
      const leaks = scanAlertForLeaks(text, {
        ...context,
        ...((c.alert as { actionDeadline?: string })?.actionDeadline !== undefined
          ? { actionDeadline: (c.alert as { actionDeadline?: string }).actionDeadline }
          : {}),
      });
      if (expect_.leaks !== undefined) expect(leaks).toEqual(expect_.leaks);
      if (expect_.leaksAtLeast !== undefined) {
        expect(leaks.length).toBeGreaterThanOrEqual(expect_.leaksAtLeast);
      }
      for (const part of expect_.contains ?? []) expect(text).toContain(part);
      for (const part of expect_.notContains ?? []) expect(text).not.toContain(part);
    });
  }

  it("pause: pause-from-the-inbox-stops-the-next-event", async () => {
    const store = new MemoryDutyStore();
    const result = await pauseFromInbox({
      actor: owner,
      duty: watchBills,
      store,
      at: "2027-03-03T09:00:00Z",
    });
    expect(result.applied).toBe(true);
    expect(result.duty?.status).toBe("paused");
    const next = taskForEvent({
      duty: result.duty ?? watchBills,
      eventId: "evt-after-pause",
      at: "2027-03-03T09:05:00Z",
    });
    expect(next.created).toBe(false);
  });

  it("disconnect: disconnect-a-source-from-the-item", async () => {
    const store = new MemoryDutyStore();
    const result = await disconnectSourceFromInbox({
      actor: owner,
      duty: watchBills,
      source: "mail/sunrise",
      store,
      at: "2027-03-03T09:10:00Z",
    });
    expect(result.applied).toBe(true);
    expect(result.duty?.scope.sources).not.toContain("mail/sunrise");
    expect(result.duty?.scope.sources).toContain("bank/sunrise");
  });

  for (const c of suite.cases.filter((k) => k.kind === "proposals")) {
    it(`proposals: ${c.id}`, () => {
      const store = new MemoryProposalStore();
      const proposal = store.propose({
        orgId: ORG,
        proposalId: "proposal-1",
        target: { kind: "duty", dutyId: "watch-bills", version: 3 },
        by: accountant,
        change: { "scope.suppliers": "Metro Flour" },
        baseVersion: 3,
        at: "2027-03-03T09:00:00Z",
      });
      expect(proposal.status).toBe("proposed");
      if (c.step === "accountant-applies") {
        expect(() =>
          store.apply({
            orgId: ORG,
            proposalId: "proposal-1",
            by: accountant,
            targetVersion: 3,
            current: { "scope.suppliers": "Metro Flour, Gulf Pack" },
            at: "2027-03-03T09:05:00Z",
          }),
        ).toThrow("only the owner's verified identity applies a proposal");
      }
      if (c.step === "stale") {
        const result = store.apply({
          orgId: ORG,
          proposalId: "proposal-1",
          by: owner,
          targetVersion: 4, // the duty moved on
          current: { "scope.suppliers": "Metro Flour, Gulf Pack" },
          at: "2027-03-03T09:05:00Z",
        });
        expect(result.status).toBe("stale");
        expect(result.diff).toEqual([
          { field: "scope.suppliers", before: "Metro Flour, Gulf Pack", after: "Metro Flour" },
        ]);
        expect(store.get(ORG, "proposal-1")?.status).toBe("stale");
      }
    });
  }
});
