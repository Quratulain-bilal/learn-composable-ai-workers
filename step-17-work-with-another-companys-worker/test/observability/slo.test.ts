import { describe, expect, it } from "vitest";
import type { TraceSpan } from "../../src/contracts/trace";
import { DEFAULT_POLICY } from "../../src/observability/policy";
import { evaluateSlos, p95, spanMs } from "../../src/observability/slo";
import { explainCase } from "../../src/observability/explain";
import { MemoryTraceStore } from "../../src/observability/store";
import { Exporter } from "../../src/observability/exporter";

const span = (over: Partial<TraceSpan> & { attributes?: TraceSpan["attributes"] } = {}): TraceSpan => ({
	traceId: "t1",
	spanId: "s1",
	name: "duty.run",
	kind: "server",
	startTime: "2027-03-03T03:00:00.000Z",
	endTime: "2027-03-03T03:00:00.500Z",
	status: "ok",
	attributes: {
		"bricks.duty.id": "morning-brief",
		"bricks.event.id": "evt-0730",
		"bricks.wake.kind": "cron",
		"bricks.tenant.org_id": "org:sunrise-bakery",
		"bricks.worker.version": "0.0.0",
		"bricks.cost.micro_usd": "0",
		...over.attributes,
	},
	...over,
});

const briefWake = { dutyId: "morning-brief", eventId: "evt-0730" };

describe("the SLOs", () => {
	it("p95 and span duration", () => {
		expect(p95([])).toBe(0);
		expect(p95([10, 20, 30, 40, 50, 60, 70, 80, 90, 100])).toBe(100);
		expect(spanMs(span())).toBe(500);
		expect(spanMs(span({ endTime: undefined }))).toBe(0);
	});

	it("does not fire when every wake has a trace and latency is low", () => {
		const alerts = evaluateSlos(DEFAULT_POLICY, { spans: [span()], expectedWakes: [briefWake], exportAttempts: 1, exportFailures: 0 });
		expect(alerts.every((a) => !a.fired)).toBe(true);
	});

	it("fires the missing-trace alert when the exporter is broken (no spans arrive)", () => {
		const alerts = evaluateSlos(DEFAULT_POLICY, { spans: [], expectedWakes: [briefWake], exportAttempts: 1, exportFailures: 1 });
		const missingTrace = alerts.find((a) => a.id === "missing-trace");
		expect(missingTrace?.fired).toBe(true);
		expect(missingTrace?.detail).toContain("morning-brief");
	});

	it("fires the missed-duty alert when the 07:30 brief is skipped", () => {
		// The bank row ran, but the brief did not.
		const bank = span({ attributes: { "bricks.duty.id": "watch-bills", "bricks.event.id": "evt-0830" } });
		const alerts = evaluateSlos(DEFAULT_POLICY, { spans: [bank], expectedWakes: [briefWake, { dutyId: "watch-bills", eventId: "evt-0830" }], exportAttempts: 2, exportFailures: 0 });
		expect(alerts.find((a) => a.id === "missing-trace")?.fired).toBe(true);
	});

	it("fires the latency alert when a decision takes longer than the SLO", () => {
		const slow = span({ endTime: "2027-03-03T03:05:00.000Z" }); // five minutes
		const alerts = evaluateSlos(
			{ ...DEFAULT_POLICY, slos: DEFAULT_POLICY.slos.map((s) => (s.measure === "latency-event-to-decision-p95-ms" ? { ...s, threshold: 60_000 } : s)) },
			{ spans: [slow], expectedWakes: [briefWake], exportAttempts: 1, exportFailures: 0 },
		);
		expect(alerts.find((a) => a.id === "missed-duty")?.fired).toBe(true);
	});

	it("stops firing once the exporter is restored", () => {
		const alerts = evaluateSlos(DEFAULT_POLICY, { spans: [span()], expectedWakes: [briefWake], exportAttempts: 2, exportFailures: 0 });
		expect(alerts.find((a) => a.id === "missing-trace")?.fired).toBe(false);
	});
});

describe("explainCase, timed", () => {
	const rows = [
		{
			companyId: "org:sunrise-bakery",
			caseId: "reference-day-0830-oven-repair",
			traceId: "trace-run",
			at: "2027-03-03T03:00:00.000Z",
			spans: [
				span({ name: "wake.queue", spanId: "s1", attributes: { "bricks.wake.kind": "queue", "bricks.duty.id": "watch-bills", "bricks.event.id": "bank/oven-repair" } }),
				span({ name: "tool.bank_transactions", spanId: "s2", attributes: { "gen_ai.tool.name": "bank_transactions", "bricks.cost.micro_usd": "0" } }),
				span({ name: "model.chat", spanId: "s3", attributes: { "gen_ai.request.model": "openai/gpt-oss-120b", "gen_ai.provider.name": "groq", "bricks.cost.micro_usd": "472" } }),
			],
		},
	];

	for (const caseId of ["reference-day-0830-oven-repair", "reference-day-0801-duplicate", "quiet-day-2027-03-01"]) {
		it(`explains ${caseId} from the spans alone, quickly`, () => {
			const t0 = performance.now();
			const e = explainCase(caseId, rows.map((r) => ({ ...r, caseId })));
			const ms = performance.now() - t0;
			console.log(`EXPLAIN ${caseId}: ${ms.toFixed(2)} ms`);
			expect(e.text.length).toBeGreaterThan(0);
			expect(ms).toBeLessThan(50);
		});
	}
});
