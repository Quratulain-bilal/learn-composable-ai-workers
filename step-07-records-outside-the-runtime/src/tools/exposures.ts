import { TOOL_REGISTRY, modelVisibleToolNames, type ToolName } from "./index";

/**
 * The two exposures of the one registry.
 *
 * - `inProcessTools()`: the function list a runtime in the same isolate gets.
 * - `mcpTools()`: the descriptors the MCP server registers.
 *
 * Both are generated from TOOL_REGISTRY, so a tool added to the registry appears
 * in both or in neither - and `test/contract/exposures.test.ts` proves the two
 * lists stay identical instead of trusting that.
 */

export type ExposedTool = {
	name: ToolName;
	description: string;
	/** The Zod schema, the same object in both exposures. */
	inputShape: unknown;
	readOnlyHint: boolean;
	destructiveHint: boolean;
};

function descriptor(name: ToolName): ExposedTool {
	const tool = TOOL_REGISTRY[name];
	return {
		name,
		description: tool.description,
		inputShape: tool.input,
		readOnlyHint: tool.readOnly,
		destructiveHint: tool.destructive,
	};
}

/** What a runtime in the same isolate receives: the model-visible tools. */
export function inProcessTools(): ExposedTool[] {
	return modelVisibleToolNames().map(descriptor);
}

/** What the MCP server registers: the same model-visible tools. */
export function mcpTools(): ExposedTool[] {
	return modelVisibleToolNames().map(descriptor);
}
