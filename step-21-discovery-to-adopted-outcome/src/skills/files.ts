import { parse } from "yaml";

/**
 * The skills as files: `skills/<name>/SKILL.md`, with front matter naming the
 * version and the KSoR document and version the skill encodes.
 *
 * A runtime that reads files gets them natively; the rest get the same files
 * through Skills over MCP (src/skills/index.ts). One source, two exposures.
 */

export type SkillFile = {
	name: string;
	version: string;
	ksorDocument: string;
	ksorVersion: string;
	description: string;
	body: string;
};

const loaded = import.meta.glob("../../skills/*/SKILL.md", {
	query: "?raw",
	import: "default",
	eager: true,
}) as Record<string, string>;

export function loadSkillFiles(): SkillFile[] {
	return Object.entries(loaded)
		.map(([path, text]) => {
			const folder = path.split("/").at(-2) ?? "";
			const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
			if (!match) throw new Error(`${folder}: SKILL.md has no front matter`);
			const front = (parse(match[1] ?? "") ?? {}) as Record<string, unknown>;
			return {
				name: String(front.name ?? folder),
				version: String(front.version ?? ""),
				ksorDocument: String(front.ksor_document ?? ""),
				ksorVersion: String(front.ksor_version ?? ""),
				description: String(front.description ?? ""),
				body: (match[2] ?? "").trim(),
			};
		})
		.sort((a, b) => a.name.localeCompare(b.name));
}
