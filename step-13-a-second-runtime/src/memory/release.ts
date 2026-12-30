import { mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { MemoryRecord, MemorySet, memorySetRef } from "../contracts/memory.ts";

export type ReleaseInput = {
	root: string;
	name: string;
	version: number;
	tenant: string;
	/** Pin exact record versions. */
	records: { id: string; version: number }[];
	releasedAt: string;
	releasedBy: string;
	note?: string;
};

function readRecord(recordsDir: string, id: string, version: number): MemoryRecord {
	const versioned = join(recordsDir, `${id}@v${version}.json`);
	const legacy = join(recordsDir, `${id}.json`);
	const p = existsSync(versioned) ? versioned : legacy;
	if (!existsSync(p)) throw new Error(`record not found: ${id}@v${version}`);
	const rec = MemoryRecord.parse(JSON.parse(readFileSync(p, "utf8")));
	if (rec.id !== id || rec.version !== version) {
		throw new Error(`record file does not match pin ${id}@v${version}`);
	}
	return rec;
}

/**
 * Publish a memory set (versioned, auditable). Validates:
 * - every referenced (id,version) exists and parses (immutable pin)
 * - every record belongs to the same tenant
 * - every record is confirmed + active (only confirmed memories enter a set)
 * - no duplicate ids
 * - refuses overwrite of an existing set version
 * - refuses name reuse across tenants
 */
export function releaseMemorySet(input: ReleaseInput): { ref: string; path: string; set: MemorySet } {
	const recordsDir = join(input.root, "memory", "records");
	const seen = new Set<string>();
	for (const pin of input.records) {
		if (seen.has(pin.id)) throw new Error(`duplicate record id in set: ${pin.id}`);
		seen.add(pin.id);
		const record = readRecord(recordsDir, pin.id, pin.version);
		if (record.tenant !== input.tenant) {
			throw new Error(`record ${pin.id} belongs to ${record.tenant}, not ${input.tenant}`);
		}
		if (record.approval.decision !== "confirmed") {
			throw new Error(`record ${pin.id} is not confirmed (decision=${record.approval.decision})`);
		}
		if (record.status !== "active") {
			throw new Error(`record ${pin.id} is not active (status=${record.status})`);
		}
	}

	const set = MemorySet.parse({
		name: input.name,
		version: input.version,
		tenant: input.tenant,
		records: input.records,
		releasedAt: input.releasedAt,
		releasedBy: input.releasedBy,
		...(input.note ? { note: input.note } : {}),
	});
	const dir = join(input.root, "memory", "sets");
	mkdirSync(dir, { recursive: true });

	// Refuse name reuse across tenants.
	if (existsSync(dir)) {
		for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
			const existing = MemorySet.parse(JSON.parse(readFileSync(join(dir, f), "utf8")));
			if (existing.name === set.name && existing.tenant !== set.tenant) {
				throw new Error(`memory set name ${set.name} already belongs to ${existing.tenant}`);
			}
		}
	}

	const ref = memorySetRef(set);
	const path = join(dir, `${ref}.json`);
	if (existsSync(path)) {
		throw new Error(`memory set already exists (immutable): ${ref}`);
	}
	writeFileSync(path, JSON.stringify(set, null, 2) + "\n");
	return { ref, path, set };
}