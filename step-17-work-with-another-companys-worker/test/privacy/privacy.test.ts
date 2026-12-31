import { describe, expect, it } from "vitest";
import {
  applyFlow,
  applyFlowWithModel,
  detect,
  mask,
  maskAndRestore,
  MemoryPlaceholderStore,
  mergeSpans,
  restore,
  type PiiSpan,
} from "../../src/privacy";
import { deleteExpiredPlaceholders, NeonPlaceholderStore } from "../../src/privacy/neon-store";
import type { SqlQuery } from "../../src/dsor/adapters/native-neon";

/**
 * Step 31: canary values never survive masking, the placeholder mapping never
 * crosses companies, detection failure refuses, and the mapping on the real
 * database carries the company on every statement and ages out.
 */

const CANARIES = {
  email: "ayesha.khan.canary@example.test",
  phone: "+92 300 1234567",
  id: "42101-1234567-8",
  account: "0123-4567-8901",
  secret: "sk_canary_secret_1234567890",
  person: "Zubaida Canary",
};

const personFilter = {
  async detect(text: string): Promise<PiiSpan[]> {
    const spans: PiiSpan[] = [];
    let at = text.indexOf(CANARIES.person);
    while (at >= 0) {
      spans.push({ label: "private_person", start: at, end: at + CANARIES.person.length, value: CANARIES.person });
      at = text.indexOf(CANARIES.person, at + 1);
    }
    return spans;
  },
};

describe("detect and mask", () => {
  it("labels the fixed formats and masks every one", () => {
    const text = `Paid ${CANARIES.email} from ${CANARIES.account}, call ${CANARIES.phone}, id ${CANARIES.id}, key ${CANARIES.secret}.`;
    const spans = detect(text);
    const labels = new Set(spans.map((s) => s.label));
    expect(labels).toContain("private_email");
    expect(labels).toContain("private_phone");
    expect(labels).toContain("private_id");
    expect(labels).toContain("account_number");
    expect(labels).toContain("secret");
    const masked = mask(text, spans);
    for (const value of Object.values(CANARIES)) {
      expect(masked).not.toContain(value);
    }
  });

  it("leaves text with no personal data unchanged", () => {
    const text = "Stock count: 12 bolts of curtain fabric at 3,000 each.";
    expect(mask(text, detect(text))).toBe(text);
  });

  it("merges overlapping matches into one span", () => {
    const spans = detect("acct 0123-4567-8901 end");
    for (let i = 1; i < spans.length; i += 1) {
      expect(spans[i]!.start).toBeGreaterThanOrEqual(spans[i - 1]!.end);
    }
  });
});

describe("mask and restore", () => {
  it("restores the real values for the same company", async () => {
    const store = new MemoryPlaceholderStore();
    const text = `Owner ${CANARIES.email} paid.`;
    const masked = await maskAndRestore(text, detect(text), store, "co-a");
    expect(masked.text).not.toContain(CANARIES.email);
    expect(await restore(masked.text, store, "co-a")).toContain(CANARIES.email);
  });

  it("another company can never restore this company's placeholders", async () => {
    const store = new MemoryPlaceholderStore();
    const text = `Owner ${CANARIES.email} paid.`;
    const masked = await maskAndRestore(text, detect(text), store, "co-a");
    const restoredForB = await restore(masked.text, store, "co-b");
    expect(restoredForB).not.toContain(CANARIES.email);
    expect(restoredForB).toContain("[PRIVATE_EMAIL_1]");
  });

  it("reuses one placeholder for a repeated value", async () => {
    const store = new MemoryPlaceholderStore();
    const text = `${CANARIES.email} and ${CANARIES.email}`;
    const masked = await maskAndRestore(text, detect(text), store, "co-a");
    expect(masked.placeholders).toEqual(["[PRIVATE_EMAIL_1]"]);
  });
});

describe("fail closed", () => {
  it("a flow that cannot detect refuses instead of passing raw text", async () => {
    const store = new MemoryPlaceholderStore();
    const broken = null as unknown as string;
    const result = await applyFlow({ flow: "log", action: "mask" }, broken, store, "co-a");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/refus/i);
  });

  it("pass is explicit and never reaches detection", async () => {
    const result = await applyFlow({ flow: "audit", action: "pass" }, "anything", new MemoryPlaceholderStore(), "co-a");
    expect(result).toEqual({ ok: true, text: "anything", action: "pass" });
  });

  it("refuse returns no text at all", async () => {
    const result = await applyFlow({ flow: "provider", action: "refuse" }, "text", new MemoryPlaceholderStore(), "co-a");
    expect(result.ok).toBe(false);
  });

  it("the filter is down: the flow refuses, and the canary is not in anything returned", async () => {
    const down = {
      async detect(): Promise<PiiSpan[]> {
        throw new Error("container stopped");
      },
    };
    const text = `Owner ${CANARIES.person} paid ${CANARIES.phone}`;
    const result = await applyFlowWithModel(
      { flow: "provider", action: "mask_and_restore" },
      text,
      new MemoryPlaceholderStore(),
      "co-a",
      down,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toMatch(/refus/i);
      expect(JSON.stringify(result)).not.toContain(CANARIES.person);
    }
  });
});

describe("the model filter and the rules together", () => {
  it("masks a name the rules cannot see, restores it only for its company", async () => {
    const store = new MemoryPlaceholderStore();
    const text = `Owner ${CANARIES.person} paid, call ${CANARIES.phone}`;
    const result = await applyFlowWithModel(
      { flow: "provider", action: "mask_and_restore" },
      text,
      store,
      "co-a",
      personFilter,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.text).not.toContain(CANARIES.person);
    expect(result.text).not.toContain(CANARIES.phone);
    expect(await restore(result.text, store, "co-a")).toContain(CANARIES.person);
    expect(await restore(result.text, store, "co-b")).not.toContain(CANARIES.person);
  });

  it("mergeSpans never overlaps and keeps the text's own values", () => {
    const text = "call 0300-1234567 now";
    const rules = detect(text);
    const model: PiiSpan[] = [{ label: "private_phone", start: 5, end: 17, value: "0300-1234567" }];
    const merged = mergeSpans(text, rules, model);
    expect(merged).toHaveLength(1);
    expect(merged[0]!.value).toBe("0300-1234567");
  });

  it("keepLabels keeps the dates a bookkeeping flow needs, and nothing else", async () => {
    const dateFilter = {
      async detect(text: string): Promise<PiiSpan[]> {
        const at = text.indexOf("September 2026");
        return [
          { label: "private_date", start: at, end: at + "September 2026".length, value: "September 2026" },
          { label: "private_person", start: text.indexOf(CANARIES.person), end: text.indexOf(CANARIES.person) + CANARIES.person.length, value: CANARIES.person },
        ];
      },
    };
    const text = `September 2026 spending, noted by ${CANARIES.person}`;
    const result = await applyFlowWithModel(
      { flow: "provider", action: "mask", keepLabels: ["private_date"] },
      text,
      new MemoryPlaceholderStore(),
      "co-a",
      dateFilter,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.text).toContain("September 2026");
    expect(result.text).not.toContain(CANARIES.person);
  });
});

describe("the placeholder mapping on the real database", () => {
  function fakeQuery(): { query: SqlQuery; calls: Array<{ sql: string; params: unknown[] }> } {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const query = (async (sql: string, params: unknown[] = []) => {
      calls.push({ sql, params });
      if (/returning id/.test(sql)) return [{ id: "1" }];
      if (/select value/.test(sql)) return [{ value: "restored" }];
      return [];
    }) as SqlQuery;
    return { query, calls };
  }

  it("carries the company as a parameter on writes and reads", async () => {
    const { query, calls } = fakeQuery();
    const store = new NeonPlaceholderStore(query);
    await store.put("co-a", "[PRIVATE_PERSON_1]", "Zubaida Canary");
    expect(await store.get("co-a", "[PRIVATE_PERSON_1]")).toBe("restored");
    expect(calls[0]!.params[0]).toBe("co-a");
    expect(calls[1]!.params[0]).toBe("co-a");
    expect(calls[1]!.sql).toMatch(/company_id = \$1/);
  });

  it("retention: deletes rows older than the chosen 7 days", async () => {
    const { query, calls } = fakeQuery();
    const now = new Date("2026-12-13T12:00:00Z");
    const deleted = await deleteExpiredPlaceholders(query, 7, now);
    expect(deleted).toBe(1);
    expect(calls[0]!.sql).toMatch(/delete from privacy_placeholders/i);
    expect(calls[0]!.params[0]).toBe("2026-12-06T12:00:00.000Z");
  });

  it("deletion by company erases only that company's mapping", async () => {
    const { query, calls } = fakeQuery();
    const store = new NeonPlaceholderStore(query);
    await store.deleteForCompany("co-a");
    expect(calls[0]!.sql).toMatch(/where company_id = \$1/);
    expect(calls[0]!.params).toEqual(["co-a"]);
  });
});
