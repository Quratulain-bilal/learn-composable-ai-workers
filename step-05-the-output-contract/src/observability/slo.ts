import type { ObservabilityPolicy } from "../contracts/observability";
import type { TraceSpan } from "../contracts/trace";

/**
 * The SLOs, evaluated from spans and records only.
 *
 * Each SLO is a measure, a threshold and the alert that fires when it is
 * broken. Two are what step 03 chose: decision latency p95, and trace
 * completeness (every wake that should have a trace has one). Export failures
 * are the third measure the policy knows, so a broken exporter shows up as a
 * missing trace rather than as silence.
 */

export type Alert = {
	id: string;
	fired: boolean;
	detail: string;
};

export type SloInput = {
	/** Every span kept for the window. */
	spans: TraceSpan[];
	/** The wakes that were expected in the window (duty and event). */
	expectedWakes: { dutyId: string; eventId: string }[];
	/** Exports that were attempted, and how many threw. */
	exportAttempts: number;
	exportFailures: number;
};

/** The p95 of a list of numbers (0 for an empty list). */
export function p95(values: number[]): number {
	if (values.length === 0) return 0;
	const sorted = [...values].sort((a, b) => a - b);
	const index = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1);
	return sorted[index] ?? 0;
}

/** How long a span took, in ms, from its own start and end times. */
export function spanMs(span: TraceSpan): number {
	if (!span.endTime) return 0;
	const start = Date.parse(span.startTime);
	const end = Date.parse(span.endTime);
	return Number.isFinite(start) && Number.isFinite(end) && end >= start ? end - start : 0;
}

/** The wake a span belongs to: its duty and event. */
function wakeKey(span: TraceSpan): string {
	return `${String(span.attributes["bricks.duty.id"] ?? "")}/${String(span.attributes["bricks.event.id"] ?? "")}`;
}

export function evaluateSlos(policy: ObservabilityPolicy, input: SloInput): Alert[] {
	const latencies = input.spans.map(spanMs).filter((ms) => ms > 0);
	const seen = new Set(input.spans.map(wakeKey));
	const missing = input.expectedWakes.filter((w) => !seen.has(`${w.dutyId}/${w.eventId}`));
	const completeness = input.expectedWakes.length === 0 ? 1 : (input.expectedWakes.length - missing.length) / input.expectedWakes.length;

	return policy.slos.map((slo) => {
		switch (slo.measure) {
			case "latency-event-to-decision-p95-ms": {
				const value = p95(latencies);
				return {
					id: slo.alert,
					fired: value > slo.threshold,
					detail: `p95 ${value} ms against ${slo.threshold} ms`,
				};
			}
			case "trace-completeness": {
				return {
					id: slo.alert,
					fired: completeness < slo.threshold,
					detail: `${(completeness * 100).toFixed(1)}% of wakes have a trace against ${(slo.threshold * 100).toFixed(0)}%` +
						(missing.length ? ` (missing: ${missing.map((m) => `${m.dutyId} ${m.eventId}`).join(", ")})` : ""),
				};
			}
			case "export-failure-rate": {
				const rate = input.exportAttempts === 0 ? 0 : input.exportFailures / input.exportAttempts;
				return {
					id: slo.alert,
					fired: rate > slo.threshold,
					detail: `${(rate * 100).toFixed(1)}% of exports failed against ${(slo.threshold * 100).toFixed(0)}%`,
				};
			}
		}
	});
}
