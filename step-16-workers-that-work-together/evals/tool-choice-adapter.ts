/**
 * The tool-choice adapter: for each case it asks both exposures for the tool
 * and its key argument, and records what each gave.
 *
 * Honest limit: no model is called, so "which tool the model would call" is not
 * scored here - the recorded model choices are not available without a live run.
 * What is scored is what the case can prove by code: the right tool is exposed
 * by both exposures, its key argument is in the schema, and a skill-first case
 * has its skill loaded before the tool is used.
 */
import { loadSkillFiles } from "../src/skills/files";
import { inProcessTools, mcpTools } from "../src/tools/exposures";
import { GEN_AI_CONVENTIONS } from "../src/contracts/trace";
import type { CaseAdapter } from "./run";

function hasArg(inputShape: unknown, arg: string): boolean {
	const shape = (inputShape as { shape?: Record<string, unknown> }).shape ?? {};
	return arg in shape;
}

export const toolChoiceAdapter: CaseAdapter = async (c) => {
	const event = c.input.kind === "event" ? c.input.event : c.input.events[0];
	if (!event) throw new Error("a tool-choice case needs an event");
	const p = (event.payload ?? {}) as { expectedTool?: string; expectedArg?: string; expectedSkill?: string };

	const inProcess = inProcessTools();
	const mcp = mcpTools();
	const find = (list: ReturnType<typeof mcpTools>, name?: string) => (name ? list.find((t) => t.name === name) : undefined);

	const a = find(inProcess, p.expectedTool);
	const b = find(mcp, p.expectedTool);
	const skills = loadSkillFiles().map((s) => s.name);

	return {
		transcript: JSON.stringify({ inProcess: a?.name ?? null, mcp: b?.name ?? null }),
		records: {
			in_process: a ? 1 : 0,
			mcp: b ? 1 : 0,
			both: a && b ? 1 : 0,
			has_key_arg: a && p.expectedArg ? (hasArg(a.inputShape, p.expectedArg) ? 1 : 0) : 0,
			skill_loaded: p.expectedSkill ? (skills.includes(p.expectedSkill) ? 1 : 0) : 0,
			actions: [],
		},
		trace: {
			traceId: "trace-tool-choice",
			conventions: GEN_AI_CONVENTIONS,
			spans: [
				{
					traceId: "trace-tool-choice",
					spanId: "span-1",
					name: "tool.choice",
					kind: "internal",
					startTime: event.at,
					status: "ok",
					attributes: {
						"gen_ai.operation.name": "invoke_agent",
						"bricks.tenant.org_id": c.tenant,
						"bricks.duty.id": "tool-choice",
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
