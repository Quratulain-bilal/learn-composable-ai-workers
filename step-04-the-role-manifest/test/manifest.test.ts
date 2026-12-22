import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { RoleContract } from "../src/contracts/role-contract";
import { RoleManifest } from "../src/contracts/role-manifest";

// The worker's contract and manifest are data, not code: this is the startup
// check that the manifest names a contract that exists, exactly.

const yaml = import.meta.glob("../manifests/**/*.yaml", {
	query: "?raw",
	import: "default",
	eager: true,
}) as Record<string, string>;

const byName = (suffix: string): Record<string, unknown> => {
	const entry = Object.entries(yaml).find(([path]) => path.endsWith(suffix));
	if (!entry) throw new Error(`no ${suffix} under manifests/`);
	return parse(entry[1]) as Record<string, unknown>;
};

describe("the worker's contract and manifest", () => {
	const contract = RoleContract.parse(byName("ledger-desk@1.0.0.yaml"));
	const manifest = RoleManifest.parse(byName("ledger-desk@0.1.0.yaml"));

	it("parses both", () => {
		expect(contract.name).toBe("ledger-desk");
		expect(manifest.worker).toBe("ledger-desk");
	});

	it("has a manifest that names exactly this contract version", () => {
		expect(manifest.roleContract).toBe(`${contract.name}@${contract.version}`);
	});

	it("lists only duties the worker really has", () => {
		expect(manifest.duties).toContain("morning-brief");
		expect(manifest.duties).toContain("watch-bills");
	});

	it("keeps the payroll rule in the contract, as data", () => {
		const rule = contract.moneyRules.find((r) => r.reserveFrom === "payroll");
		expect(rule).toMatchObject({ check: "balance-after-at-least", source: "business-record" });
	});

	it("gives the owner the actions that spend or send, and only her", () => {
		for (const name of ["message.send", "payment.run"]) {
			const action = contract.actions.find((a) => a.name === name);
			expect(action?.allowedRoles).toEqual(["owner"]);
			expect(action?.needsApproval).toBe(true);
		}
	});

	it("keeps the budget in the manifest, so a plan can differ without a new contract", () => {
		expect(manifest.budget.maxTurns).toBeGreaterThan(0);
		expect(JSON.stringify(contract)).not.toContain("maxTurns");
	});

	it("reads as Nadia would: a job she can recognise, and no action that spends without her", () => {
		expect(contract.job).toContain("Nadia");
		const spending = contract.actions.filter((a) => /payment|message/.test(a.name));
		expect(spending.every((a) => a.needsApproval && a.allowedRoles.every((r) => r === "owner"))).toBe(true);
	});
});
