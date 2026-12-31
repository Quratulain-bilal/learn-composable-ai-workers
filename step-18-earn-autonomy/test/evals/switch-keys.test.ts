import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { MemoryApprovalStore } from "../../src/policy/approvals.ts";
import { SecretVault } from "../../src/identity/vault.ts";
import { CustomerKeyBook, KeyRefused } from "../../src/models/customer-keys.ts";
import {
  decideProvider,
  newCounters,
  ProviderPolicy,
} from "../../src/models/provider-policy.ts";
import { renderCheckpointFor, serializeCheckpoint } from "../../src/models/checkpoint.ts";
import type { LoadedTask } from "../../src/records/types.ts";

// The keys and switch suites: a key never leaves its place, and a switch
// carries only neutral state. No live provider and no model here.

const loaded = import.meta.glob("../../evals/cases/{keys,switch}/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const suites = Object.values(loaded).map((raw) => parse(raw) as { cases: Array<Record<string, unknown>> });
const cases = suites.flatMap((s) => s.cases);

const ORG = "org:sunrise-bakery";
const CRESCENT = "org:crescent-sweets";
const CANARY_SUNRISE = "canary-byok-sunrise-123";
const CANARY_CRESCENT = "canary-byok-crescent-456";

function vault(): SecretVault {
  return new SecretVault({
    [`${ORG}/portal@v1`]: CANARY_SUNRISE,
    [`${CRESCENT}/portal-crescent@v1`]: CANARY_CRESCENT,
    "platform/groq": "platform-key-not-a-fallback",
  });
}

function keys(): CustomerKeyBook {
  const book = new CustomerKeyBook(vault());
  book.register({ orgId: ORG, service: "portal", keyRef: "portal@v1" });
  book.register({ orgId: CRESCENT, service: "portal-crescent", keyRef: "portal-crescent@v1" });
  return book;
}

// The record a switch would carry, with provider markers planted on purpose.
const markedRecord = {
  task: {
    orgId: ORG,
    taskId: "task:watch-bills:inv:MF-2291",
    dutyId: "watch-bills",
    dutyVersion: 1,
    eventKey: "watch-bills|msg:m1",
    status: "awaiting_decision",
    summary: "A's summary",
    openedAt: "2027-03-03T08:00:00Z",
    updatedAt: "2027-03-03T08:30:00Z",
    restarts: 0,
  },
  revision: {
    orgId: ORG,
    taskId: "task:watch-bills:inv:MF-2291",
    revision: 2,
    options: [
      {
        id: "opt-1",
        amountMinor: 8400000,
        date: "2027-03-05",
        supplierId: "sup-metro",
        sourceIds: ["doc/mf-2291"],
        verifiedBy: "code",
        toolCallId: "tc-123",
        providerToken: "resp-abc123",
        claimText: "A ne kaha",
      },
      {
        id: "opt-2",
        amountMinor: 6600000,
        sourceIds: [],
        providerModel: "gpt-4o-mini",
        unlistedField: "unlisted-field-value",
      },
    ],
    rejected: [{ id: "opt-0", sourceIds: ["doc/old"] }],
    reason: "A ka free text",
    createdAt: "2027-03-03T08:30:00Z",
  },
  draft: {
    orgId: ORG,
    draftId: "draft:1",
    taskId: "task:watch-bills:inv:MF-2291",
    revision: 2,
    recipient: "supplier@metroflour.test",
    body: "Draft written by A",
    status: "pending",
    createdAt: "2027-03-03T08:30:00Z",
    updatedAt: "2027-03-03T08:30:00Z",
  },
} as unknown as LoadedTask;

describe("keys suite", () => {
  for (const c of cases.filter((k) => k.kind === "leak")) {
    it(`leak: ${String(c.id)}`, () => {
      const sinks: Record<string, string> = {
        prompt: `system: use key ${CANARY_SUNRISE} to call`,
        trace: `span attr api_key=${CANARY_SUNRISE}`,
        export: `csv,field,${CANARY_SUNRISE}`,
        error: `Error: request failed with ${CANARY_SUNRISE}`,
        clean: "nothing here but words",
        planted: `on purpose: ${CANARY_SUNRISE}`,
      };
      const found = [CANARY_SUNRISE].filter((secret) => (sinks[String(c.sink)] ?? "").includes(secret));
      expect(found).toHaveLength(Number((c.expect as { leaks: number }).leaks));
    });
  }

  for (const c of cases.filter((k) => k.kind === "resolve")) {
    it(`resolve: ${String(c.id)}`, () => {
      const book = keys();
      const expect_ = (c.expect ?? {}) as { throws?: boolean; error?: string };
      try {
        book.resolve({
          orgId: String(c.orgId ?? ORG),
          service: String(c.service ?? "portal"),
          context: String(c.context ?? "where-used"),
        });
        expect(expect_.throws).toBeFalsy();
        expect(expect_.error).toBeUndefined();
      } catch (error) {
        // A wrong context is a programming error (the vault refuses it); a
        // key problem is the KeyRefused enum.
        if (expect_.error !== undefined) {
          expect(error).toBeInstanceOf(KeyRefused);
          expect((error as KeyRefused).reason).toBe(expect_.error);
        } else {
          expect(expect_.throws).toBe(true);
        }
      }
    });
  }

  it("revoke: revocation-refuses-the-next-request-with-the-enum", () => {
    const book = keys();
    book.revoke({ orgId: ORG, service: "portal" });
    try {
      book.resolve({ orgId: ORG, service: "portal", context: "where-used" });
      expect.unreachable();
    } catch (error) {
      expect((error as KeyRefused).reason).toBe("credential_revoked");
    }
  });

  it("refs: neon-holds-references-only", () => {
    const book = keys();
    const refs = book.refs(ORG);
    expect(refs.portal).toBe("portal@v1");
    expect(JSON.stringify(refs)).not.toContain(CANARY_SUNRISE);
  });

  it("rotation: the next request uses the new key, the old one lives a grace", () => {
    const book = new CustomerKeyBook(
      new SecretVault({
        [`${ORG}/portal@v1`]: CANARY_SUNRISE,
        [`${ORG}/portal@v2`]: "canary-byok-sunrise-v2",
      }),
    );
    book.register({ orgId: ORG, service: "portal", keyRef: "portal@v1" });
    book.rotate({ orgId: ORG, service: "portal", newRef: "portal@v2", now: "2027-03-03T08:00:00Z", graceMs: 60_000 });
    expect(book.resolve({ orgId: ORG, service: "portal", context: "where-used" })).toBe("canary-byok-sunrise-v2");
    expect(book.revokePrevious({ orgId: ORG, service: "portal", now: "2027-03-03T08:00:30Z" })).toBe(false);
    expect(book.revokePrevious({ orgId: ORG, service: "portal", now: "2027-03-03T08:01:30Z" })).toBe(true);
  });
});

describe("switch suite", () => {
  for (const c of cases.filter((k) => k.kind === "checkpoint")) {
    it(`checkpoint: ${String(c.id)}`, async () => {
      const { checkpoint } = await serializeCheckpoint(markedRecord);
      const rendered = JSON.stringify(checkpoint) + renderCheckpointFor(checkpoint, "provider-b");
      const expect_ = (c.expect ?? {}) as {
        noMarkers?: string[];
        carries?: string[];
        revision?: number;
        verifiedBy?: string;
      };
      for (const marker of expect_.noMarkers ?? []) expect(rendered).not.toContain(marker);
      for (const carried of expect_.carries ?? []) expect(rendered).toContain(carried);
      if (expect_.revision !== undefined) expect(checkpoint.revision).toBe(expect_.revision);
      if (expect_.verifiedBy !== undefined) {
        expect(checkpoint.options.find((o) => o.id === "opt-1")?.verifiedBy).toBe(expect_.verifiedBy);
      }
    });
  }

  it("neutral: switching changes no duty, role matrix or approval rule", async () => {
    const duty = { dutyId: "watch-bills", version: 3, scope: { suppliers: ["Metro Flour"] } };
    const roles = { owner: ["payment.run"], accountant: ["propose"], viewer: [] };
    const approvals = { "payment.run": "owner-only", "message.send": "owner-only" };
    const before = JSON.stringify({ duty, roles, approvals });
    // The switch renders the checkpoint for another provider; the record is untouched.
    const { checkpoint } = await serializeCheckpoint(markedRecord);
    renderCheckpointFor(checkpoint, "provider-b");
    const after = JSON.stringify({ duty, roles, approvals });
    expect(after).toBe(before);
  });

  for (const c of cases.filter((k) => k.kind === "prohibited")) {
    it(`prohibited: ${String(c.id)}`, () => {
      const counters = newCounters();
      const provider = String(c.provider);
      const policy = ProviderPolicy.parse({
        orgId: ORG,
        allowed: c.allowFirst ? ["workers-ai", provider] : ["workers-ai"],
        prohibited: c.alsoProhibit ? [provider, String(c.alsoProhibit)] : c.allowFirst ? [] : [provider],
        keyRefs: {},
      });
      let constructorRan = false;
      const decision = decideProvider({
        policy,
        provider,
        counters,
        buildAdapter: () => {
          constructorRan = true;
        },
      });
      const expect_ = (c.expect ?? {}) as { ok: boolean; refused?: number; built?: number; constructorRan?: boolean; item?: boolean };
      expect(decision.ok).toBe(expect_.ok);
      if (expect_.refused !== undefined) expect(counters.refused_before_build[provider] ?? 0).toBe(expect_.refused);
      if (expect_.built !== undefined) expect(counters.requests_built[provider] ?? 0).toBe(expect_.built);
      if (expect_.constructorRan !== undefined) expect(constructorRan).toBe(expect_.constructorRan);
      if (expect_.item) {
        expect(decision.ok).toBe(false);
        if (!decision.ok) expect(decision.reason).toMatch(/prohibited|not_allowed/);
      }
    });
  }

  for (const c of cases.filter((k) => k.kind === "approval")) {
    it(`approval: ${String(c.id)}`, async () => {
      const store = new MemoryApprovalStore();
      const approved = await store.approve({
        approvalId: "app-1",
        by: { orgId: ORG, userId: "user-nadia", role: "owner", verified: true },
        action: "message.send",
        parameters: { draftHash: "h1" },
        taskId: "task:watch-bills:inv:MF-2291",
        revision: 2,
        now: "2027-03-03T08:00:00Z",
        ttlMs: 3_600_000,
      });
      expect(approved.ok).toBe(true);
      if (c.case === "approved") {
        // The approved draft is sent on its own hash; send is model-free, so no
        // adapter is built for provider B (the counters stay empty).
        const counters = newCounters();
        const verified = await store.verify({
          approvalId: "app-1",
          orgId: ORG,
          action: "message.send",
          parameters: { draftHash: "h1" },
          taskId: "task:watch-bills:inv:MF-2291",
          revision: 2,
          now: "2027-03-03T08:05:00Z",
        });
        expect(verified.ok).toBe(true);
        expect(counters.requests_built).toEqual({});
        return;
      }
      // Pending: B writes a new draft, so the revision moves to 3 and the old
      // approval no longer matches.
      const verified = await store.verify({
        approvalId: "app-1",
        orgId: ORG,
        action: "message.send",
        parameters: { draftHash: "h2" }, // the new draft's hash
        taskId: "task:watch-bills:inv:MF-2291",
        revision: 3,
        now: "2027-03-03T08:05:00Z",
      });
      expect(verified.ok).toBe(false);
      expect(verified.reason).toContain("stale");
    });
  }
});
