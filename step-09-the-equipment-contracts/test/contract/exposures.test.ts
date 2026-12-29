import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { inProcessTools, mcpTools } from "../../src/tools/exposures";
import { loadSkillFiles } from "../../src/skills/files";
import { RoleManifest } from "../../src/contracts/role-manifest";

// One definition, two exposures: this test fails if a name, description,
// schema, annotation or version ever differs between them.

const manifestText = import.meta.glob("../../manifests/ledger-desk@0.1.0.yaml", {
	query: "?raw",
	import: "default",
	eager: true,
}) as Record<string, string>;

const manifest = RoleManifest.parse(parse(Object.values(manifestText)[0] ?? ""));

describe("the tool exposures", () => {
	it("lists the same tools, in the same order, in process and over MCP", () => {
		const a = inProcessTools().map((t) => t.name);
		const b = mcpTools().map((t) => t.name);
		expect(a.length).toBeGreaterThan(0);
		expect(a).toEqual(b);
	});

	it("gives each tool the same description, schema and annotations in both", () => {
		const inProc = inProcessTools();
		const mcp = mcpTools();
		for (const [i, tool] of inProc.entries()) {
			const other = mcp[i]!;
			expect(other.name).toBe(tool.name);
			expect(other.description).toBe(tool.description);
			expect(other.inputShape).toBe(tool.inputShape); // the same Zod object, not a copy
			expect(other.readOnlyHint).toBe(tool.readOnlyHint);
			expect(other.destructiveHint).toBe(tool.destructiveHint);
		}
	});
});

describe("the skills", () => {
	const files = loadSkillFiles();

	it("exist as files with front matter", () => {
		expect(files.length).toBeGreaterThan(0);
		for (const skill of files) {
			expect(skill.name, "a name").not.toBe("");
			expect(skill.description.length, `${skill.name} has a description`).toBeGreaterThan(20);
			expect(skill.body.length, `${skill.name} has a body`).toBeGreaterThan(50);
		}
	});

	it("carry a version and the KSoR document and version they encode", () => {
		for (const skill of files) {
			expect(skill.version, `${skill.name} version`).toMatch(/^\d+\.\d+\.\d+$/);
			expect(skill.ksorDocument, `${skill.name} ksor_document`).not.toBe("");
			expect(skill.ksorVersion, `${skill.name} ksor_version`).not.toBe("");
		}
	});

	it("are exactly the skills the manifest names, at the same versions", () => {
		const fromFiles = files.map((s) => `${s.name}@${s.version}`).sort();
		const fromManifest = manifest.skills.map((s) => `${s.name}@${s.version}`).sort();
		expect(fromFiles).toEqual(fromManifest);
	});

	it("have unique names", () => {
		const names = files.map((s) => s.name);
		expect(new Set(names).size).toBe(names.length);
	});
});
