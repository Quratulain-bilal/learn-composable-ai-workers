import {
	MemoryRecord,
	MemorySet,
	parseMemorySetRef,
	type RecallRequest,
	type RecallResult,
	type RecallHit,
} from "../contracts/memory.ts";

export type MemoryStoreOptions = {
	records: MemoryRecord[];
	sets: MemorySet[];
};

function recordKey(id: string, version: number): string {
	return `${id}@v${version}`;
}

/**
 * Memory store (source of truth = versioned files in git under memory/).
 *
 * Records are immutable per (id,version) file; sets pin exact (id,version).
 * Use `loadMemoryStore()` (Node/fs) in scripts, or
 * `memoryStoreFromModules()` (import.meta.glob) in tests/workers.
 */
export class FileMemoryStore {
	private readonly records: MemoryRecord[];
	private readonly sets: MemorySet[];
	private readonly byKey: Map<string, MemoryRecord>;

	constructor(opts: MemoryStoreOptions) {
		this.records = opts.records.map((r) => MemoryRecord.parse(r));
		this.sets = opts.sets.map((s) => MemorySet.parse(s));
		this.byKey = new Map();
		for (const r of this.records) {
			const k = recordKey(r.id, r.version);
			if (this.byKey.has(k)) throw new Error(`duplicate memory record version: ${k}`);
			this.byKey.set(k, r);
		}
		// Validate set pins resolve to existing records of same tenant.
		for (const s of this.sets) {
			for (const ref of s.records) {
				const rec = this.byKey.get(recordKey(ref.id, ref.version));
				if (!rec) throw new Error(`memory set ${s.name}@${s.version} pins missing record ${ref.id}@v${ref.version}`);
				if (rec.tenant !== s.tenant) throw new Error(`memory set ${s.name}@${s.version} pins cross-tenant record ${ref.id}`);
			}
		}
	}

	loadRecords(): MemoryRecord[] { return this.records.map((r) => structuredClone(r)); }
	loadSets(): MemorySet[] { return this.sets.map((s) => structuredClone(s)); }

	getRecord(id: string, version: number): MemoryRecord | undefined {
		const r = this.byKey.get(recordKey(id, version));
		return r ? structuredClone(r) : undefined;
	}

	getSet(ref: string): MemorySet {
		const { name, version } = parseMemorySetRef(ref);
		const set = this.sets.find((s) => s.name === name && s.version === version);
		if (!set) throw new Error(`memory set not found: ${ref}`);
		return structuredClone(set);
	}

	allRecords(): MemoryRecord[] { return this.loadRecords(); }
}

export type RecallOptions = {
	/** Injectable ranker for tests (e.g. model-switch). Default: keyword overlap. */
	rank?: (query: string, body: string, tags: string[]) => number;
};

/** Simple deterministic ranker: keyword overlap (lowercased tokens). */
export function keywordRank(query: string, body: string, tags: string[]): number {
	const tokens = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 2);
	const q = new Set(tokens(query));
	if (q.size === 0) return 0;
	const hay = new Set([...tokens(body), ...tags.flatMap(tokens)]);
	let hit = 0;
	for (const t of q) if (hay.has(t)) hit++;
	return hit / q.size;
}

function parseMs(iso: string): number {
	const ms = Date.parse(iso);
	if (Number.isNaN(ms)) throw new Error(`invalid datetime: ${iso}`);
	return ms;
}

function isValidAt(record: MemoryRecord, now: string): boolean {
	const nowMs = parseMs(now);
	const fromMs = parseMs(record.validity.from);
	if (fromMs > nowMs) return false;
	if (record.validity.until) {
		const untilMs = parseMs(record.validity.until);
		if (untilMs <= nowMs) return false; // expired at/after until
	}
	return true;
}

/**
 * Recall: filter FIRST (tenant, set membership, pinned version, status, validity, scope),
 * THEN rank by similarity. "Search is not permission."
 */
export function recall(store: FileMemoryStore, req: RecallRequest, opts: RecallOptions = {}): RecallResult {
	const rank = opts.rank ?? keywordRank;
	const set = store.getSet(req.memorySet);
	const nowMs = parseMs(req.now); // validates now

	// Permission/scope/validity gate BEFORE ranking.
	const eligible: MemoryRecord[] = [];
	for (const pin of set.records) {
		const r = store.getRecord(pin.id, pin.version);
		if (!r) continue;                                  // pinned version missing => not eligible
		if (r.tenant !== req.tenant) continue;             // tenant isolation
		if (r.tenant !== set.tenant) continue;             // set must belong to same tenant
		if (r.status !== "active") continue;               // active only
		if (r.approval.decision !== "confirmed") continue; // confirmed only
		if (!isValidAt(r, req.now)) continue;              // validity window (uses Date.parse)
		if (req.scope && r.scope !== req.scope && r.scope !== "company") continue; // scope filter
		// pinned version must match the record (immutable pin)
		if (r.version !== pin.version) continue;
		eligible.push(r);
	}
	// nowMs referenced to keep lint honest about validated now
	void nowMs;

	const scored: RecallHit[] = eligible.map((r) => ({
		recordId: r.id,
		version: r.version,
		scope: r.scope,
		body: r.body,
		score: rank(req.query, r.body, r.tags),
	}));

	// Rank by score desc, then id for stability. Drop zero-score hits when query is non-empty.
	const hits = scored
		.filter((h) => req.query.trim() === "" || h.score > 0)
		.sort((a, b) => b.score - a.score || a.recordId.localeCompare(b.recordId))
		.slice(0, req.limit);

	return {
		query: req.query,
		memorySet: req.memorySet,
		eligibleIds: eligible.map((r) => r.id).sort(),
		hits,
	};
}

/**
 * Convenience wrapper matching the brief's shape:
 * recall(query, trustedContext, memorySet, now, scope?)
 * trustedContext carries the tenant (org id) — never from the query.
 */
export function recallForContext(
	store: FileMemoryStore,
	query: string,
	trustedContext: { orgId: string },
	memorySet: string,
	now: string,
	opts: (RecallOptions & { scope?: string; limit?: number }) = {},
): RecallResult {
	return recall(store, {
		query,
		tenant: trustedContext.orgId,
		memorySet,
		scope: opts.scope,
		now,
		limit: opts.limit ?? 10,
	}, opts);
}

/** Load from import.meta.glob maps (Vite/vitest). JSON modules expose the value as default. */
export function memoryStoreFromModules(
	recordModules: Record<string, unknown>,
	setModules: Record<string, unknown>,
): FileMemoryStore {
	const unwrap = (m: unknown): unknown =>
		m && typeof m === "object" && "default" in (m as Record<string, unknown>)
			? (m as Record<string, unknown>).default
			: m;
	const records = Object.values(recordModules).map((m) => MemoryRecord.parse(unwrap(m)));
	const sets = Object.values(setModules).map((m) => MemorySet.parse(unwrap(m)));
	return new FileMemoryStore({ records, sets });
}
