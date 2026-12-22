import type { OutboundModelRequest } from "../contracts/outbound-log";
import type { SqlQuery } from "../dsor/adapters/native-neon";

// Where the port writes every outbound model request. Two implementations:
// the in-memory one for tests, the Neon one for the deployed worker. Nothing
// outside src/models/ writes through this interface.

export interface OutboundLog {
	/** Inserts the open row, then completes it in place (upsert by requestId). */
	write(row: OutboundModelRequest): Promise<void>;
}

/** Tests and local runs: keeps every write in order, keyed by requestId. */
export class MemoryOutboundLog implements OutboundLog {
	readonly rows = new Map<string, OutboundModelRequest>();
	/** Every write in order: proves the row was open before the request left. */
	readonly history: OutboundModelRequest[] = [];

	async write(row: OutboundModelRequest): Promise<void> {
		this.rows.set(row.requestId, row);
		this.history.push(row);
	}

	get(requestId: string): OutboundModelRequest | undefined {
		return this.rows.get(requestId);
	}

	all(): OutboundModelRequest[] {
		return [...this.rows.values()];
	}
}

/**
 * The deployed log on Neon. The table (migrations/0046) has RLS on the
 * tenant setting like every other table; the tenant in each row comes from
 * the verified envelope the port already carries, never from model input.
 */
export class NeonOutboundLog implements OutboundLog {
	// A plain field, not a constructor parameter property: the qualify
	// script runs this file under node's type stripping, which supports
	// only erasable syntax.
	private readonly query: SqlQuery;

	constructor(query: SqlQuery) {
		this.query = query;
	}

	async write(row: OutboundModelRequest): Promise<void> {
		await this.query(
			`insert into outbound_model_requests
			   (request_id, tenant, duty, provider, model_id, status,
			    tokens_in, tokens_out, cost_micro_usd, started_at, finished_at, error)
			 values ($1, $2, $3, $4, $5, $6, $7, $8, $9::numeric, $10::timestamptz, $11::timestamptz, $12)
			 on conflict (request_id) do update set
			   status = excluded.status,
			   tokens_in = excluded.tokens_in,
			   tokens_out = excluded.tokens_out,
			   cost_micro_usd = excluded.cost_micro_usd,
			   finished_at = excluded.finished_at,
			   error = excluded.error`,
			[
				row.requestId,
				row.tenant,
				row.duty,
				row.provider,
				row.modelId,
				row.status,
				row.tokensIn,
				row.tokensOut,
				row.costMicroUsd,
				row.startedAt,
				row.finishedAt ?? null,
				row.error ?? null,
			],
		);
	}
}
