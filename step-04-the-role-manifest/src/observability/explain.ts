import type { StoredTrace } from "./store";

/**
 * `explainCase(caseId)`: answer "why did the worker do this?" from one case's
 * spans alone - what woke it, what ran, which model and tool calls, what each
 * cost, and where it stopped or why it stayed quiet.
 *
 * It reads only the trace: never a runtime's console, never the worker's own
 * claim about itself.
 */

export type ModelCall = { model: string; provider: string; costMicroUsd: number };

export type Explanation = {
	caseId: string;
	/** What woke the worker, in order (bricks.wake.kind). */
	woke: string[];
	/** Every span's name, in order. */
	ran: string[];
	modelCalls: ModelCall[];
	toolCalls: string[];
	costMicroUsd: number;
	/** The first span that ended in error, if any. */
	stopped: string | null;
	/** Why it stayed quiet, when nothing acted. */
	quiet: string | null;
	/** The same answer as a few sentences. */
	text: string;
};

const asNumber = (value: unknown): number => {
	const n = Number(value);
	return Number.isFinite(n) ? n : 0;
};

export function explainCase(caseId: string, rows: StoredTrace[]): Explanation {
	const spans = rows.flatMap((row) => row.spans);

	const woke = spans.map((s) => String(s.attributes["bricks.wake.kind"] ?? "")).filter(Boolean);
	const ran = spans.map((s) => s.name);

	const modelCalls: ModelCall[] = spans
		.filter((s) => s.attributes["gen_ai.request.model"] !== undefined)
		.map((s) => ({
			model: String(s.attributes["gen_ai.request.model"]),
			provider: String(s.attributes["gen_ai.provider.name"] ?? s.attributes["bricks.model.provider"] ?? "unknown"),
			costMicroUsd: asNumber(s.attributes["bricks.cost.micro_usd"]),
		}));

	const toolCalls = spans
		.filter((s) => s.attributes["gen_ai.tool.name"] !== undefined)
		.map((s) => String(s.attributes["gen_ai.tool.name"]));

	const costMicroUsd = spans.reduce((sum, s) => sum + asNumber(s.attributes["bricks.cost.micro_usd"]), 0);

	const failed = spans.find((s) => s.status === "error");
	const stopped = failed ? `${failed.name} (${String(failed.attributes["error.type"] ?? "error")})` : null;

	const acted = toolCalls.length > 0 || modelCalls.length > 0;
	const quiet = acted ? null : "it woke, read nothing, and took no model or tool call, so it stayed quiet";

	const text = [
		`${caseId}: woken by ${woke.length ? [...new Set(woke)].join(", ") : "nothing recorded"}.`,
		`It ran ${ran.length} span(s): ${ran.join(" then ") || "none"}.`,
		modelCalls.length
			? `Model calls: ${modelCalls.map((m) => `${m.model} via ${m.provider} (${m.costMicroUsd} micro-USD)`).join("; ")}.`
			: "No model call.",
		toolCalls.length ? `Tool calls: ${toolCalls.join(", ")}.` : "No tool call.",
		`Cost ${costMicroUsd} micro-USD.`,
		stopped ? `It stopped at ${stopped}.` : quiet ? `It stayed quiet: ${quiet}.` : "It finished without an error.",
	].join(" ");

	return { caseId, woke, ran, modelCalls, toolCalls, costMicroUsd, stopped, quiet, text };
}
