import { describe, expect, it } from "vitest";
import { MemoryRecord, MemorySet, memorySetRef, parseMemorySetRef } from "../../src/contracts/memory.ts";
import { memoryStoreFromModules } from "../../src/memory/index.ts";
import { releaseMemorySet } from "../../src/memory/release.ts";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const recordModules = import.meta.glob("../../memory/records/*.json", { eager: true }) as Record<string, unknown>;
const setModules = import.meta.glob("../../memory/sets/*.json", { eager: true }) as Record<string, unknown>;
const store = memoryStoreFromModules(recordModules, setModules);

const baseRecord = () => ({
	id: "mem-1",
	tenant: "org:sunrise-bakery",
	kind: "correction" as const,
	scope: "supplier:Metro Flour",
	body: "Call Asif before any date change.",
	tags: ["asif", "metro flour", "call", "date"],
	provenance: { sourceId: "manual:1", actorId: "user:nadia", at: "2027-01-10T09:00:00Z" },
	approval: { approvedBy: "user:nadia", approvedAt: "2027-01-10T09:05:00Z", decision: "confirmed" as const },
	validity: { from: "2027-01-10T09:05:00Z" },
	status: "active" as const,
	version: 1,
	history: [{ version: 1, at: "2027-01-10T09:05:00Z", by: "user:nadia", change: "created" }],
});

function writeRecord(dir: string, rec: unknown) {
	const r = rec as { id: string; version: number };
	mkdirSync(join(dir, "memory", "records"), { recursive: true });
	writeFileSync(join(dir, "memory", "records", `${r.id}@v${r.version}.json`), JSON.stringify(rec));
}

describe("memory contract", () => {
	it("accepts a valid confirmed record", () => {
		const r = MemoryRecord.parse(baseRecord());
		expect(r.id).toBe("mem-1");
	});

	it("rejects an active record that was never confirmed (no approver decision)", () => {
		const bad = { ...baseRecord(), approval: { approvedBy: "user:nadia", approvedAt: "2027-01-10T09:05:00Z", decision: "proposed" as const } };
		expect(() => MemoryRecord.parse(bad)).toThrow(/confirmed/);
	});

	it("rejects a record whose history does not include the current version", () => {
		const bad = { ...baseRecord(), version: 2 };
		expect(() => MemoryRecord.parse(bad)).toThrow(/history/);
	});

	it("rejects non-monotonic history", () => {
		const bad = { ...baseRecord(), version: 2, history: [
			{ version: 2, at: "2027-01-10T09:05:00Z", by: "user:nadia", change: "x" },
			{ version: 1, at: "2027-01-10T09:06:00Z", by: "user:nadia", change: "y" },
		] };
		expect(() => MemoryRecord.parse(bad)).toThrow(/increasing/);
	});

	it("rejects a record with until before from", () => {
		const bad = { ...baseRecord(), validity: { from: "2027-02-01T00:00:00Z", until: "2027-01-01T00:00:00Z" } };
		expect(() => MemoryRecord.parse(bad)).toThrow(/validity/);
	});

	it("rejects a non-ISO datetime (e.g. 'never')", () => {
		const bad = { ...baseRecord(), validity: { from: "2027-01-01T00:00:00Z", until: "never" } };
		expect(() => MemoryRecord.parse(bad)).toThrow();
	});

	it("accepts an expired-status record (kept for history, never recalled)", () => {
		const r = MemoryRecord.parse({ ...baseRecord(), status: "expired", validity: { from: "2026-11-01T00:00:00Z", until: "2026-12-01T00:00:00Z" } });
		expect(r.status).toBe("expired");
	});

	it("parses a memory set and round-trips its ref", () => {
		const set = MemorySet.parse({
			name: "ledger-desk-memories", version: 1, tenant: "org:sunrise-bakery",
			records: [{ id: "mem-sunrise-001", version: 1 }, { id: "mem-sunrise-002", version: 1 }],
			releasedAt: "2027-01-12T10:10:00Z", releasedBy: "user:nadia",
		});
		expect(memorySetRef(set)).toBe("ledger-desk-memories@1");
		expect(parseMemorySetRef("ledger-desk-memories@1")).toEqual({ name: "ledger-desk-memories", version: 1 });
	});

	it("rejects a set that names a record from another company at release time", () => {
		const root = mkdtempSync(join(tmpdir(), "mem-"));
		writeRecord(root, {
			id: "mem-crescent-001", tenant: "org:crescent-sweets", kind: "fact", scope: "company",
			body: "Crescent only.", tags: ["crescent"], provenance: { sourceId: "m", actorId: "u", at: "2027-01-01T00:00:00Z" },
			approval: { approvedBy: "u", approvedAt: "2027-01-01T00:00:00Z", decision: "confirmed" },
			validity: { from: "2027-01-01T00:00:00Z" }, status: "active", version: 1,
			history: [{ version: 1, at: "2027-01-01T00:00:00Z", by: "u", change: "c" }],
		});
		expect(() => releaseMemorySet({
			root, name: "ledger-desk-memories", version: 9, tenant: "org:sunrise-bakery",
			records: [{ id: "mem-crescent-001", version: 1 }], releasedAt: "2027-02-01T00:00:00Z", releasedBy: "user:nadia",
		})).toThrow(/belongs to/);
	});

	it("refuses to overwrite an existing released set (immutable)", () => {
		const root = mkdtempSync(join(tmpdir(), "mem-"));
		writeRecord(root, { ...baseRecord() });
		const input = {
			root, name: "ledger-desk-memories", version: 1, tenant: "org:sunrise-bakery",
			records: [{ id: "mem-1", version: 1 }], releasedAt: "2027-02-01T00:00:00Z", releasedBy: "user:nadia",
		};
		releaseMemorySet(input);
		expect(() => releaseMemorySet(input)).toThrow(/already exists/);
	});

	it("refuses name reuse across tenants", () => {
		const root = mkdtempSync(join(tmpdir(), "mem-"));
		writeRecord(root, { ...baseRecord() });
		writeRecord(root, { ...baseRecord(), id: "mem-c", tenant: "org:crescent-sweets" });
		releaseMemorySet({ root, name: "shared-name", version: 1, tenant: "org:sunrise-bakery", records: [{ id: "mem-1", version: 1 }], releasedAt: "2027-02-01T00:00:00Z", releasedBy: "user:nadia" });
		expect(() => releaseMemorySet({ root, name: "shared-name", version: 2, tenant: "org:crescent-sweets", records: [{ id: "mem-c", version: 1 }], releasedAt: "2027-02-02T00:00:00Z", releasedBy: "user:bilal" })).toThrow(/already belongs/);
	});

	it("real memory records and the released set parse", () => {
		const records = store.loadRecords();
		expect(records.length).toBeGreaterThanOrEqual(4);
		const set = store.getSet("ledger-desk-memories@1");
		expect(set.tenant).toBe("org:sunrise-bakery");
		expect(set.records.map((r) => r.id)).toEqual(["mem-sunrise-001", "mem-sunrise-002"]);
		expect(set.records.every((r) => r.version === 1)).toBe(true);
	});

	it("manifest memorySet matches the policy contract (no drift)", async () => {
		const { ROLE_MANIFEST } = await import("../../src/policy/contract.ts");
		// YAML is the source file; contract must name the same set.
		const yamlMods = import.meta.glob("../../manifests/ledger-desk@0.1.0.yaml", { eager: true, query: "?raw", import: "default" }) as Record<string, string>;
		const yaml = Object.values(yamlMods)[0] ?? "";
		const m = /memorySet:\s*(.+)/.exec(yaml);
		expect(m?.[1]?.trim()).toBe(ROLE_MANIFEST.memorySet);
		expect(ROLE_MANIFEST.memorySet).toBe("ledger-desk-memories@1");
	});
});