/**
 * The tool registry: every tool the worker and its MCP server use, defined once.
 *
 * The definitions live in ./index.ts (one object per tool, with its input
 * schema, annotations, role and handler). This module is the name the rest of
 * the code imports, so there is one place to look and one place to change.
 */
export {
	TOOL_REGISTRY,
	toolNames,
	modelVisibleToolNames,
	rolesAtLeast,
	type ToolDefinition,
	type ToolName,
	type ToolRole,
} from "./index";
