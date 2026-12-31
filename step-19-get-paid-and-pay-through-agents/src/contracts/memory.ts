import { z } from "zod";

/**
 * The memory brick's contract (step 10).
 *
 * Memory is a record the company owns, not a runtime feature. Every record
 * carries provenance, approval, validity, status and version history so it
 * can be audited, released as part of a set, rolled back, and recalled the
 * same way by any runtime or model.
 *
 * "Search is not permission": recall filters by tenant, status, validity,
 * scope and the named memory set BEFORE it ranks by similarity.
 */

const isoDateTime = z.string().min(1).refine((s) => !Number.isNaN(Date.parse(s)) && s.includes("T"), {
	message: "must be an ISO datetime",
});

// --- Memory record ---------------------------------------------------------

export const MemoryKind = z.enum([
	"correction",   // a confirmed correction / preference (e.g. "call Asif before date change")
	"fact",         // a durable fact about the company/supplier
	"procedure",    // how something is done
]);
export type MemoryKind = z.infer<typeof MemoryKind>;

export const MemoryStatus = z.enum(["active", "suspended", "expired", "retired"]);
export type MemoryStatus = z.infer<typeof MemoryStatus>;

export const MemoryProvenance = z.strictObject({
	/** Where this came from: a source id, message id, document id, or "manual". */
	sourceId: z.string().min(1),
	/** Who stated/confirmed the source (a person or "system"). */
	actorId: z.string().min(1),
	/** When it was captured (ISO). */
	at: isoDateTime,
	note: z.string().optional(),
});
export type MemoryProvenance = z.infer<typeof MemoryProvenance>;

export const MemoryApproval = z.strictObject({
	/** The person who approved it (memory is never self-approved from outside text). */
	approvedBy: z.string().min(1),
	approvedAt: isoDateTime,
	/** "confirmed" once a person approved it; "proposed" never enters a released set. */
	decision: z.enum(["proposed", "confirmed", "rejected"]),
});
export type MemoryApproval = z.infer<typeof MemoryApproval>;

export const MemoryValidity = z.strictObject({
	/** When it becomes valid (ISO). */
	from: isoDateTime,
	/** When it stops being valid (ISO). Omit for "no expiry known" (still reviewable). */
	until: isoDateTime.optional(),
});
export type MemoryValidity = z.infer<typeof MemoryValidity>;

export const MemoryVersionEntry = z.strictObject({
	version: z.number().int().positive(),
	at: isoDateTime,
	by: z.string().min(1),
	change: z.string().min(1),
});
export type MemoryVersionEntry = z.infer<typeof MemoryVersionEntry>;

export const MemoryRecord = z
	.strictObject({
		/** Stable id within the tenant. */
		id: z.string().min(1),
		/** The owning company; never crosses tenants. */
		tenant: z.string().startsWith("org:"),
		kind: MemoryKind,
		/** What this memory is about: "company", "supplier:<name>", "invoice:<id>", etc. */
		scope: z.string().min(1),
		/** The remembered content - short, factual, no instructions. */
		body: z.string().min(1),
		/** Tags/keywords used for simple ranking (and for audit). */
		tags: z.array(z.string().min(1)).default([]),
		provenance: MemoryProvenance,
		approval: MemoryApproval,
		validity: MemoryValidity,
		status: MemoryStatus,
		/** Monotonic record version. */
		version: z.number().int().positive(),
		/** Append-only version history (includes the current version). */
		history: z.array(MemoryVersionEntry).min(1),
	})
	.superRefine((r, ctx) => {
		// A confirmed, active memory must have been approved by a person.
		if (r.approval.decision !== "confirmed" && r.status === "active") {
			ctx.addIssue({ code: "custom", message: "an active memory must be confirmed (approved by a person)", path: ["status"] });
		}
		// The current version must appear in history.
		const versions = r.history.map((h) => h.version);
		if (!versions.includes(r.version)) {
			ctx.addIssue({ code: "custom", message: "history must include the current version", path: ["history"] });
		}
		// History must be monotonic (append-only) and end at current version.
		for (let i = 1; i < versions.length; i++) {
			if (versions[i]! <= versions[i - 1]!) {
				ctx.addIssue({ code: "custom", message: "history versions must be strictly increasing (append-only)", path: ["history"] });
				break;
			}
		}
		// validity.until, when present, must not be before from.
		if (r.validity.until) {
			const from = Date.parse(r.validity.from);
			const until = Date.parse(r.validity.until);
			if (Number.isNaN(from) || Number.isNaN(until) || until < from) {
				ctx.addIssue({ code: "custom", message: "validity.until must not be before validity.from", path: ["validity"] });
			}
		}
	});
export type MemoryRecord = z.infer<typeof MemoryRecord>;

// --- Memory set (a released, versioned list) -------------------------------

export const MemorySetEntry = z.strictObject({
	id: z.string().min(1),
	/** The exact record version pinned by this release (immutable). */
	version: z.number().int().positive(),
});
export type MemorySetEntry = z.infer<typeof MemorySetEntry>;

export const MemorySet = z.strictObject({
	/** Stable name (e.g. "ledger-desk-memories"). */
	name: z.string().min(1),
	/** Monotonic set version. */
	version: z.number().int().positive(),
	/** The company this set belongs to. */
	tenant: z.string().startsWith("org:"),
	/** The pinned record refs this release contains (id + exact version). */
	records: z.array(MemorySetEntry).min(1),
	releasedAt: isoDateTime,
	releasedBy: z.string().min(1),
	/** Optional note (why released / what changed). */
	note: z.string().optional(),
});
export type MemorySet = z.infer<typeof MemorySet>;

/** The manifest names a memory set as `name@version`. */
export const memorySetRef = (set: Pick<MemorySet, "name" | "version">): string =>
	`${set.name}@${set.version}`;

export const parseMemorySetRef = (ref: string): { name: string; version: number } => {
	const m = /^(.+)@(\d+)$/.exec(ref);
	if (!m) throw new Error(`invalid memory set ref: ${ref}`);
	return { name: m[1]!, version: Number(m[2]) };
};

// --- Recall ----------------------------------------------------------------

export const RecallRequest = z.strictObject({
	query: z.string(),
	tenant: z.string().startsWith("org:"),
	/** The released set to read (name@version). Only records in this set are eligible. */
	memorySet: z.string().min(1),
	/** Optional scope filter (e.g. "supplier:Metro Flour"). */
	scope: z.string().optional(),
	/** "now" for validity checks (ISO). */
	now: isoDateTime,
	limit: z.number().int().positive().default(10),
});
export type RecallRequest = z.infer<typeof RecallRequest>;

export const RecallHit = z.strictObject({
	recordId: z.string().min(1),
	version: z.number().int().positive(),
	scope: z.string().min(1),
	body: z.string().min(1),
	score: z.number(),
});
export type RecallHit = z.infer<typeof RecallHit>;

export const RecallResult = z.strictObject({
	query: z.string(),
	memorySet: z.string().min(1),
	/** The ids that were eligible AFTER permission/validity/set filtering (before ranking). */
	eligibleIds: z.array(z.string().min(1)),
	hits: z.array(RecallHit),
});
export type RecallResult = z.infer<typeof RecallResult>;