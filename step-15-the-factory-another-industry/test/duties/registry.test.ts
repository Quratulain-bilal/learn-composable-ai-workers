import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { DutyRecord } from "../../src/duties/index.ts";
import { ROLE_MANIFEST } from "../../src/policy/contract.ts";

// Step 9's two duties: registered in the role manifest, with records the
// schema accepts. A duty widens nothing - it is data read back before a run.

const files = import.meta.glob("../../duties/*.yaml", {
	query: "?raw",
	import: "default",
	eager: true,
}) as Record<string, string>;

const manifestYaml = import.meta.glob("../../manifests/ledger-desk@0.1.0.yaml", {
	query: "?raw",
	import: "default",
	eager: true,
}) as Record<string, string>;

describe("the step 9 duties in the registry", () => {
	it("has a record for each duty, and all parse as duty records", () => {
		const entries = Object.entries(files);
		const names = entries.map(([path]) => path.split("/").pop());
		// Step 9 Sunrise duties must exist; other workers may add duties.
		expect(names).toContain("fetch-supplier-statement@v1.yaml");
		expect(names).toContain("prepare-close-workbook@v1.yaml");
		for (const [, text] of entries) {
			const duty = DutyRecord.parse(parse(text));
			expect(typeof duty.orgId).toBe("string");
			expect(["draft","proposed","active","paused","cancelled"]).toContain(duty.status);
		}
	});

	it("names both in the role manifest, code and yaml alike", () => {
		expect(ROLE_MANIFEST.duties).toContain("fetch-supplier-statement");
		expect(ROLE_MANIFEST.duties).toContain("prepare-close-workbook");
		const yaml = parse(Object.values(manifestYaml)[0] ?? "") as { duties: string[] };
		expect(yaml.duties).toEqual(ROLE_MANIFEST.duties);
	});

	it("neither sunrise step-9 duty asks for an action that spends or sends", () => {
		for (const [path, text] of Object.entries(files)) {
			if (!path.includes("fetch-supplier-statement") && !path.includes("prepare-close-workbook")) continue;
			const duty = DutyRecord.parse(parse(text));
			expect(duty.scope.actions.every((a) => a === "read" || a === "prepare")).toBe(true);
			expect(duty.envelope.approvals).toEqual([]);
			expect(duty.envelope.autoApproveBelowMinor).toBe(0);
		}
	});
});
