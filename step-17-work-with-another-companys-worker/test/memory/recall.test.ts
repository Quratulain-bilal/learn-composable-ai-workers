import { describe, expect, it } from "vitest";
import { recall, keywordRank, memoryStoreFromModules, FileMemoryStore } from "../../src/memory/index.ts";
import type { MemoryRecord, MemorySet } from "../../src/contracts/memory.ts";

const recordModules = import.meta.glob("../../memory/records/*.json", { eager: true }) as Record<string, unknown>;
const setModules = import.meta.glob("../../memory/sets/*.json", { eager: true }) as Record<string, unknown>;
const store = memoryStoreFromModules(recordModules, setModules);

function mkStore(records: MemoryRecord[], sets: MemorySet[]) {
	return new FileMemoryStore({ records, sets });
}

const baseRec = (over: Partial<MemoryRecord> = {}): MemoryRecord => ({
	id: "mem-x",
	tenant: "org:sunrise-bakery",
	kind: "fact",
	scope: "supplier:Metro Flour",
	body: "Metro Flour note.",
	tags: ["metro", "flour"],
	provenance: { sourceId: "s1", actorId: "user:nadia", at: "2027-01-01T00:00:00Z" },
	approval: { approvedBy: "user:nadia", approvedAt: "2027-01-01T00:00:00Z", decision: "confirmed" },
	validity: { from: "2027-01-01T00:00:00Z" },
	status: "active",
	version: 1,
	history: [{ version: 1, at: "2027-01-01T00:00:00Z", by: "user:nadia", change: "c" }],
	...over,
});
const baseSet = (records: { id: string; version: number }[], over: Partial<MemorySet> = {}): MemorySet => ({
	name: "ledger-desk-memories",
	version: 1,
	tenant: "org:sunrise-bakery",
	records,
	releasedAt: "2027-01-02T00:00:00Z",
	releasedBy: "user:nadia",
	...over,
});

describe("memory recall (search is not permission)", () => {
	it("recalls Sunrise memories for a matching question and returns their ids", () => {
		const result = recall(store, {
			query: "Asif Metro Flour date change call",
			tenant: "org:sunrise-bakery",
			memorySet: "ledger-desk-memories@1",
			now: "2027-03-01T00:00:00Z",
			limit: 10,
		});
		expect(result.eligibleIds).toEqual(["mem-sunrise-001", "mem-sunrise-002"]);
		expect(result.hits[0]!.recordId).toBe("mem-sunrise-001");
		expect(result.hits[0]!.body).toMatch(/Asif/);
	});

	it("never returns another company's memory (tenant isolation)", () => {
		const result = recall(store, {
			query: "Metro Flour escalate Bilal",
			tenant: "org:sunrise-bakery",
			memorySet: "ledger-desk-memories@1",
			now: "2027-03-01T00:00:00Z",
			limit: 10,
		});
		expect(result.hits.some((h) => h.recordId.startsWith("mem-crescent"))).toBe(false);
		expect(result.hits.some((h) => h.body.includes("Bilal"))).toBe(false);
		expect(result.eligibleIds.some((id) => id.startsWith("mem-crescent"))).toBe(false);
	});

	it("Crescent recalls only its own memory, never Sunrise's", () => {
		const result = recall(store, {
			query: "Metro Flour escalate call Asif Gulf Pack",
			tenant: "org:crescent-sweets",
			memorySet: "crescent-memories@1",
			now: "2027-03-01T00:00:00Z",
			limit: 10,
		});
		expect(result.eligibleIds).toEqual(["mem-crescent-001"]);
		expect(result.hits[0]!.recordId).toBe("mem-crescent-001");
		expect(result.hits.some((h) => h.recordId.startsWith("mem-sunrise"))).toBe(false);
	});

	it("does not recall an expired/invalid memory even if in store", () => {
		// mem-sunrise-003 is expired (until 2026-12-01) and not in the released set
		const result = recall(store, {
			query: "WhatsApp Metro Flour urgent",
			tenant: "org:sunrise-bakery",
			memorySet: "ledger-desk-memories@1",
			now: "2027-03-01T00:00:00Z",
			limit: 10,
		});
		expect(result.hits.some((h) => h.recordId === "mem-sunrise-003")).toBe(false);
	});

	it("does not recall an unconfirmed (proposed) memory", () => {
		const result = recall(store, {
			query: "late payments penalty Metro Flour",
			tenant: "org:sunrise-bakery",
			memorySet: "ledger-desk-memories@1",
			now: "2027-03-01T00:00:00Z",
			limit: 10,
		});
		expect(result.hits.some((h) => h.recordId === "mem-sunrise-004")).toBe(false);
	});

	it("filters by scope before ranking", () => {
		const result = recall(store, {
			query: "supplier preference",
			tenant: "org:sunrise-bakery",
			memorySet: "ledger-desk-memories@1",
			scope: "supplier:Gulf Pack",
			now: "2027-03-01T00:00:00Z",
			limit: 10,
		});
		// only Gulf Pack scope (and company-scoped, none) eligible; Metro Flour excluded by scope
		expect(result.eligibleIds).toEqual(["mem-sunrise-002"]);
	});

	it("filters an EXPIRED record that IS inside the released set (by validity.until)", () => {
		const rec = baseRec({ id: "mem-exp", body: "Expired Metro Flour note", validity: { from: "2027-01-01T00:00:00Z", until: "2027-02-01T00:00:00Z" } });
		const s = mkStore([rec], [baseSet([{ id: "mem-exp", version: 1 }])]);
		const r = recall(s, { query: "Metro Flour note", tenant: "org:sunrise-bakery", memorySet: "ledger-desk-memories@1", now: "2027-03-01T00:00:00Z", limit: 10 });
		expect(r.eligibleIds).toEqual([]);
		expect(r.hits).toEqual([]);
	});

	it("filters an expired record by timezone-aware comparison (not string compare)", () => {
		// until is 03:00+05:00 which is 2027-02-28T22:00:00Z, so at 2027-03-01T00:00:00Z it IS expired
		const rec = baseRec({ id: "mem-tz", body: "Timezone Metro Flour note", validity: { from: "2027-01-01T00:00:00Z", until: "2027-03-01T03:00:00+05:00" } });
		const s = mkStore([rec], [baseSet([{ id: "mem-tz", version: 1 }])]);
		const r = recall(s, { query: "Metro Flour note", tenant: "org:sunrise-bakery", memorySet: "ledger-desk-memories@1", now: "2027-03-01T00:00:00Z", limit: 10 });
		expect(r.eligibleIds).toEqual([]);
	});

	it("filters a SUSPENDED record that IS inside the released set", () => {
		const rec = baseRec({ id: "mem-sus", status: "suspended", body: "Suspended Metro Flour note" });
		const s = mkStore([rec], [baseSet([{ id: "mem-sus", version: 1 }])]);
		const r = recall(s, { query: "Metro Flour note", tenant: "org:sunrise-bakery", memorySet: "ledger-desk-memories@1", now: "2027-03-01T00:00:00Z", limit: 10 });
		expect(r.eligibleIds).toEqual([]);
	});

	it("filters an UNCONFIRMED record that IS inside the released set", () => {
		const rec = baseRec({ id: "mem-prop", body: "Proposed Metro Flour note", approval: { approvedBy: "user:nadia", approvedAt: "2027-01-01T00:00:00Z", decision: "proposed" as any }, status: "suspended" });
		const s = mkStore([rec], [baseSet([{ id: "mem-prop", version: 1 }])]);
		const r = recall(s, { query: "Metro Flour note", tenant: "org:sunrise-bakery", memorySet: "ledger-desk-memories@1", now: "2027-03-01T00:00:00Z", limit: 10 });
		expect(r.eligibleIds).toEqual([]);
	});

	it("rejects a cross-tenant record pinned in a set (defense in depth, constructor)", () => {
		const rec = baseRec({ id: "mem-other", tenant: "org:crescent-sweets", body: "Crescent secret" });
		expect(() => mkStore([rec], [baseSet([{ id: "mem-other", version: 1 }])])).toThrow(/cross-tenant/);
	});

	it("Sunrise tenant cannot recall from Crescent's released set (cross-tenant set isolation)", () => {
		const result = recall(store, {
			query: "Metro Flour escalate Bilal",
			tenant: "org:sunrise-bakery",
			memorySet: "crescent-memories@1",
			now: "2027-03-01T00:00:00Z",
			limit: 10,
		});
		expect(result.eligibleIds).toEqual([]);
		expect(result.hits).toEqual([]);
	});

	it("rollback: pointing at v1 returns v1 pinned content even when v2 exists", () => {
		const v1 = baseRec({ id: "mem-r", version: 1, body: "Call Asif before any date change.", history: [{ version: 1, at: "2027-01-01T00:00:00Z", by: "user:nadia", change: "c" }] });
		const v2 = baseRec({ id: "mem-r", version: 2, body: "Do NOT call Asif (bad edit).", history: [
			{ version: 1, at: "2027-01-01T00:00:00Z", by: "user:nadia", change: "c" },
			{ version: 2, at: "2027-02-01T00:00:00Z", by: "user:nadia", change: "bad" },
		] });
		const set1 = baseSet([{ id: "mem-r", version: 1 }], { version: 1 });
		const set2 = baseSet([{ id: "mem-r", version: 2 }], { version: 2, releasedAt: "2027-02-01T00:00:00Z" });
		const s = mkStore([v1, v2], [set1, set2]);
		const r1 = recall(s, { query: "Asif call date change", tenant: "org:sunrise-bakery", memorySet: "ledger-desk-memories@1", now: "2027-03-01T00:00:00Z", limit: 10 });
		const r2 = recall(s, { query: "Asif call date change", tenant: "org:sunrise-bakery", memorySet: "ledger-desk-memories@2", now: "2027-03-01T00:00:00Z", limit: 10 });
		expect(r1.hits[0]!.body).toMatch(/Call Asif/);
		expect(r1.hits[0]!.version).toBe(1);
		expect(r2.hits[0]!.body).toMatch(/Do NOT call/);
		expect(r2.hits[0]!.version).toBe(2);
	});

	it("model-switch: same recalled memory ids regardless of ranker (model)", () => {
		const req = {
			query: "Asif Metro Flour date change call",
			tenant: "org:sunrise-bakery",
			memorySet: "ledger-desk-memories@1",
			now: "2027-03-01T00:00:00Z",
			limit: 10,
		} as const;

		// "Model A" ranker: keyword overlap (default)
		const a = recall(store, req, { rank: keywordRank });
		// "Model B" ranker: reversed/odd scoring � different ranking function, same data
		const b = recall(store, req, { rank: (_q, body) => (body.includes("Asif") ? 0.1 : 0.9) });

		// The ELIGIBLE set (permission/validity/set filter) is identical � this is the contract.
		expect(a.eligibleIds).toEqual(b.eligibleIds);
		// The top recalled id for this query is the same memory record (the Asif one) is present in both.
		expect(a.hits.map((h) => h.recordId)).toContain("mem-sunrise-001");
		expect(b.hits.map((h) => h.recordId)).toContain("mem-sunrise-001");
		// No cross-tenant, no expired, no unconfirmed in either.
		for (const res of [a, b]) {
			expect(res.hits.some((h) => h.recordId.startsWith("mem-crescent"))).toBe(false);
			expect(res.hits.some((h) => h.recordId === "mem-sunrise-003")).toBe(false);
			expect(res.hits.some((h) => h.recordId === "mem-sunrise-004")).toBe(false);
		}
	});
});