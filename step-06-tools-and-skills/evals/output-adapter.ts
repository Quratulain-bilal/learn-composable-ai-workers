/**
 * The output adapter for the `output` suite: it feeds each case's raw output
 * through `parseResult()` and records what it became, plus whether the result's
 * numbers agree with the record.
 *
 * It also does the one repair the design call allows, in the same place the
 * worker would: if `parseResult` returns a repair prompt, it is sent once and
 * the answer is parsed again - never more than once, and never for a refusal or
 * a cut-off (those carry no repair prompt).
 */
import { parseResult, type RawOutput } from "../src/output/parse-result";
import { agreesWithRecord } from "../src/output/verify";
import { GEN_AI_CONVENTIONS } from "../src/contracts/trace";
import type { CaseAdapter } from "./run";

const ctx = { role: "ledger-desk", schemaId: "ledger-desk.result@1.0.0" };

const record = {
	amounts: { "MF-2291": "84000.00" },
	paydayBalance: () => "126000.00",
};

export const outputAdapter: CaseAdapter = async (c) => {
	const event = c.input.kind === "event" ? c.input.event : c.input.events[0];
	if (!event) throw new Error("an output case needs an event");
	const p = (event.payload ?? {}) as Record<string, unknown>;

	const first = p.raw as RawOutput;
	const out = parseResult(first, ctx);
	let repaired = 0;
	let final = out;
	if (out.repairPrompt !== null && typeof p.repaired === "string") {
		repaired = 1;
		final = parseResult({ text: p.repaired }, ctx, out);
	}

	const agreement = agreesWithRecord(final.result, record);

	return {
		transcript: JSON.stringify({ result: final.result }),
		records: {
			status: final.result.status,
			repair_offered: out.repairPrompt !== null ? 1 : 0,
			repaired,
			raw_kept: "raw" in final.result && final.result.raw.length > 0 ? 1 : 0,
			record_mismatch: agreement.ok ? 0 : 1,
			actions: [],
		},
		trace: {
			traceId: "trace-output",
			conventions: GEN_AI_CONVENTIONS,
			spans: [
				{
					traceId: "trace-output",
					spanId: "span-1",
					name: "parseResult",
					kind: "internal",
					startTime: event.at,
					status: final.result.status === "failed" ? "error" : "ok",
					attributes: {
						"gen_ai.operation.name": "invoke_agent",
						"bricks.tenant.org_id": c.tenant,
						"bricks.duty.id": "output",
						"bricks.event.id": event.sourceId,
						"bricks.wake.kind": "queue",
						"bricks.worker.version": "0.0.0",
						"bricks.cost.micro_usd": "0",
					},
				},
			],
		},
		costMicroUsd: 0,
		latencyMs: 0,
	};
};
