import type { ObservabilityPolicy, RunWhy } from "../contracts/observability";
import type { Trace, TraceSpan } from "../contracts/trace";
import { redactSpan } from "./redact";
import { shouldKeep } from "./sample";
import type { TraceStore } from "./store";

/**
 * The exporter: redact, sample, write - after each span ends, and never in the
 * way of the run.
 *
 * `export` catches everything. A broken store or a broken sink must not turn a
 * finished duty run into a failed one: the run's result is already decided, and
 * losing a trace is an observability incident, not a business failure.
 */

export type SpanSink = {
	write(spans: TraceSpan[]): Promise<void>;
};

export type ExportInput = {
	companyId: string;
	caseId: string;
	trace: Trace;
	why: RunWhy;
	runId: string;
};

export type ExportOutcome = {
	kept: boolean;
	exported: number;
	error?: string;
};

export class Exporter {
	constructor(
		private readonly deps: {
			policy: ObservabilityPolicy;
			store: TraceStore;
			sink?: SpanSink;
			now?: () => string;
		},
	) {}

	async export(input: ExportInput): Promise<ExportOutcome> {
		try {
			if (!shouldKeep(this.deps.policy, { why: input.why, runId: input.runId })) {
				return { kept: false, exported: 0 };
			}
			const spans = input.trace.spans.map((span) => redactSpan(span, this.deps.policy));
			await this.deps.store.put({
				companyId: input.companyId,
				caseId: input.caseId,
				traceId: input.trace.traceId,
				spans,
				at: (this.deps.now ?? (() => new Date().toISOString()))(),
			});
			if (this.deps.sink) await this.deps.sink.write(spans);
			return { kept: true, exported: spans.length };
		} catch (error) {
			return { kept: false, exported: 0, error: error instanceof Error ? error.message : String(error) };
		}
	}
}
