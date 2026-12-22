import type { ObservabilityPolicy } from "../contracts/observability";
import type { TraceSpan } from "../contracts/trace";
import type { TenantSql } from "../records/tenant-sql";
import { mayRead, readMustBeLogged, type Reader } from "./access";

/**
 * The trace store, keyed by company, and the one read path into it.
 *
 * A trace holds a person's balance and their supplier's email, so it is read
 * the way records are: the company comes from verified identity, an operator's
 * read is written down, and a reader from another company gets nothing.
 */

export type StoredTrace = {
	companyId: string;
	caseId: string;
	traceId: string;
	spans: TraceSpan[];
	at: string;
};

export type AccessRecord = {
	role: string;
	companyId: string;
	caseId: string;
	at: string;
	allowed: boolean;
};

export type AccessLog = (record: AccessRecord) => void | Promise<void>;

export interface TraceStore {
	put(row: StoredTrace): Promise<void>;
	get(companyId: string, caseId: string): Promise<StoredTrace[]>;
	/** Delete every row of this company older than the cutoff. Returns how many. */
	deleteBefore(companyId: string, cutoff: string): Promise<number>;
}

export class MemoryTraceStore implements TraceStore {
	private readonly rows: StoredTrace[] = [];

	async put(row: StoredTrace): Promise<void> {
		this.rows.push(row);
	}

	async get(companyId: string, caseId: string): Promise<StoredTrace[]> {
		return this.rows.filter((r) => r.companyId === companyId && r.caseId === caseId);
	}

	async deleteBefore(companyId: string, cutoff: string): Promise<number> {
		let deleted = 0;
		for (let i = this.rows.length - 1; i >= 0; i--) {
			const row = this.rows[i]!;
			if (row.companyId === companyId && row.at < cutoff) {
				this.rows.splice(i, 1);
				deleted++;
			}
		}
		return deleted;
	}
}

/**
 * Neon, tenant-scoped: every statement carries the company as its first
 * parameter, so the row-level security policy applies (as `usage_rows` does).
 */
export class NeonTraceStore implements TraceStore {
	constructor(private readonly sql: TenantSql) {}

	async put(row: StoredTrace): Promise<void> {
		await this.sql(row.companyId, (query) =>
			query(
				`insert into trace_spans (org_id, case_id, trace_id, spans, at)
				 values ($1, $2, $3, $4, $5)`,
				[row.companyId, row.caseId, row.traceId, JSON.stringify(row.spans), row.at],
			),
		);
	}

	async deleteBefore(companyId: string, cutoff: string): Promise<number> {
		return this.sql(companyId, async (query) => {
			const rows = await query<Record<string, unknown>>(
				`delete from trace_spans where org_id = $1 and at < $2 returning 1`,
				[companyId, cutoff],
			);
			return rows.length;
		});
	}

	async get(companyId: string, caseId: string): Promise<StoredTrace[]> {
		return this.sql(companyId, async (query) => {
			const rows = await query<Record<string, unknown>>(
				`select org_id, case_id, trace_id, spans, at from trace_spans
				 where org_id = $1 and case_id = $2 order by at`,
				[companyId, caseId],
			);
			return rows.map((r) => ({
				companyId: String(r.org_id),
				caseId: String(r.case_id),
				traceId: String(r.trace_id),
				spans: JSON.parse(String(r.spans)) as TraceSpan[],
				at: String(r.at),
			}));
		});
	}
}

/**
 * The only read path: checks the reader, logs the read, then reads.
 * A reader from another company gets an empty list, not an error.
 */
export async function readTrace(deps: {
	store: TraceStore;
	policy: ObservabilityPolicy;
	reader: Reader;
	companyId: string;
	caseId: string;
	log: AccessLog;
	now?: () => string;
}): Promise<StoredTrace[]> {
	const allowed = mayRead(deps.policy, deps.reader, deps.companyId);
	if (readMustBeLogged(deps.policy, deps.reader)) {
		await deps.log({
			role: deps.reader.role,
			companyId: deps.companyId,
			caseId: deps.caseId,
			at: (deps.now ?? (() => new Date().toISOString()))(),
			allowed,
		});
	}
	if (!allowed) return [];
	return deps.store.get(deps.companyId, deps.caseId);
}

/**
 * Deletes every stored trace older than its data class's retention.
 *
 * A policy that says "content for 30 days" and nothing that deletes is a
 * promise, not a rule. A customer's security review asks what deletes the
 * traces, so this is that answer, per company and per data class.
 */
export async function expire(deps: {
	store: TraceStore;
	policy: ObservabilityPolicy;
	companyId: string;
	now: Date;
	dataClass?: "content" | "identifier" | "safety" | "approval";
}): Promise<number> {
	const wanted = deps.dataClass ?? "identifier";
	const days = deps.policy.retention.find((r) => r.dataClass === wanted)?.days ?? 0;
	const cutoff = new Date(deps.now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
	return deps.store.deleteBefore(deps.companyId, cutoff);
}
