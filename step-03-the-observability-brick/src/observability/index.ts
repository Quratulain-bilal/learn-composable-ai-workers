/**
 * The observability brick: the path every span takes after the run.
 *
 * - redact  (./redact.ts)   what leaves the worker, attribute by attribute
 * - sample  (./sample.ts)   which runs are kept, always-keep first
 * - export  (./exporter.ts) redact, sample, write - never failing the run
 * - store   (./store.ts)    keyed by company, read per company, operator reads logged
 * - explain (./explain.ts)  why the worker did this, from the spans alone
 */
export { redactSpan, looksLikeEmail, looksLikeSecret } from "./redact";
export { shareOf, shouldKeep, type RunFacts } from "./sample";
export { Exporter, type ExportInput, type ExportOutcome, type SpanSink } from "./exporter";
export {
	MemoryTraceStore,
	NeonTraceStore,
	expire,
	readTrace,
	type AccessLog,
	type AccessRecord,
	type StoredTrace,
	type TraceStore,
} from "./store";
export { mayRead, readMustBeLogged, type Reader } from "./access";
export { explainCase, type Explanation, type ModelCall } from "./explain";
