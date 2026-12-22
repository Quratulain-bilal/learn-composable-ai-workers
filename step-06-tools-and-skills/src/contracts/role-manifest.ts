import { z } from "zod";

/**
 * The role manifest: how one worker version is assembled.
 *
 * It names the Role Contract it implements (by name and version), and holds
 * what a company or a plan negotiates rather than what the role *is*: the
 * duties, the skills, the MCP servers and their tools, the memory set, the
 * model policy, the budget and the runtime adapter.
 *
 * A manifest is operational, not signed: changing a budget must never mean
 * re-signing the contract, and must never widen what the worker may do.
 */
export const RoleManifest = z.object({
	worker: z.string().min(1),
	version: z.string().regex(/^\d+\.\d+\.\d+$/, "a version is major.minor.patch"),
	/** Exactly `name@major.minor.patch`, so a manifest cannot pick up a newer contract silently. */
	roleContract: z.string().regex(/^[\w-]+@\d+\.\d+\.\d+$/, "the contract is named as name@version"),
	duties: z.array(z.string().min(1)).default([]),
	skills: z.array(z.object({ name: z.string().min(1), version: z.string().min(1) })).default([]),
	mcpServers: z.array(z.object({ name: z.string().min(1), tools: z.array(z.string().min(1)).min(1) })).default([]),
	/** A placeholder until step 10. */
	memorySet: z.string().min(1).default("placeholder"),
	/** A placeholder until step 8. */
	modelPolicy: z.string().min(1).default("placeholder"),
	budget: z.object({
		maxTurns: z.number().int().positive(),
		maxSeconds: z.number().int().positive(),
		maxCostUsd: z.number().nonnegative(),
		runsPerDay: z.number().int().positive(),
		/** Over this, an action that needs approval asks for it. */
		approvalThresholdUsd: z.number().nonnegative(),
	}),
	/** The result schema this worker answers in, by id and version, from the registry. */
	output: z.string().min(1).default("ledger-desk.result@1.0.0"),
	/** Which adapter runs it today: `pi-durable` or `openai-agents`. */
	runtimeAdapter: z.string().min(1),
});

export type RoleManifest = z.infer<typeof RoleManifest>;
