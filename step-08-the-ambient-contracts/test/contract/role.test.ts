import { describe, expect, it } from "vitest";
import { toJSONSchema } from "zod";
import { RoleContract } from "../../src/contracts/role-contract";
import { TenantEnvelope } from "../../src/contracts/tenant-envelope";
import { RoleManifest } from "../../src/contracts/role-manifest";

const contract = {
	name: "ledger-desk",
	version: "1.0.0",
	job: "Keep Sunrise Bakery's books: watch bills, prepare the morning brief, never pay without Nadia.",
	actions: [
		{ name: "message.send", needsApproval: true, allowedRoles: ["owner"] },
		{ name: "payment.run", needsApproval: true, allowedRoles: ["owner"] },
		{ name: "duty.pause", needsApproval: false, allowedRoles: ["owner"] },
		{ name: "propose", needsApproval: false, allowedRoles: ["owner", "accountant"] },
	],
	dataClasses: ["public", "customer-financial", "personal"],
	approvers: ["owner"],
	moneyRules: [{ id: "payroll-covered", check: "balance-after-at-least", reserveFrom: "payroll", source: "business-record" }],
	stopConditions: ["stop_switch", "budget_exhausted"],
} as const;

const envelope = {
	orgId: "org:sunrise-bakery",
	userId: "user-nadia",
	requestId: "req-1",
	caseId: "case-1",
	dutyId: "watch-bills",
	eventId: "evt-0830",
} as const;

const manifest = {
	worker: "ledger-desk",
	version: "0.1.0",
	roleContract: "ledger-desk@1.0.0",
	duties: ["morning-brief", "watch-bills", "chase-missing", "keep-close-moving"],
	skills: [{ name: "bank-statement-parser", version: "1.0.0" }],
	mcpServers: [{ name: "ledger", tools: ["bank_transactions", "mail_search"] }],
	memorySet: "placeholder",
	modelPolicy: "placeholder",
	budget: { maxTurns: 12, maxSeconds: 120, maxCostUsd: 0.25, runsPerDay: 200, approvalThresholdUsd: 0 },
	runtimeAdapter: "pi-durable",
} as const;

describe("the Role Contract", () => {
	it("parses a full contract", () => {
		const parsed = RoleContract.parse(contract);
		expect(parsed.actions).toHaveLength(4);
		expect(parsed.moneyRules[0]?.reserveFrom).toBe("payroll");
		expect(parsed.promptLine).toContain("refuse");
	});

	it("rejects a non-semver version", () => {
		for (const version of ["1.0", "v1", "1.0.0.0", ""]) {
			expect(RoleContract.safeParse({ ...contract, version }).success).toBe(false);
		}
	});

	it("rejects an action with no role that may do it", () => {
		expect(RoleContract.safeParse({ ...contract, actions: [{ name: "payment.run", allowedRoles: [] }] }).success).toBe(false);
	});

	it("rejects duplicate action names", () => {
		const actions = [contract.actions[0], contract.actions[0]];
		expect(RoleContract.safeParse({ ...contract, actions }).success).toBe(false);
	});

	it("rejects a money rule that does not say where its numbers come from", () => {
		expect(RoleContract.safeParse({ ...contract, moneyRules: [{ id: "x", check: "balance-after-at-least", reserveFrom: "payroll" }] }).success).toBe(false);
	});

	it("rejects an unknown data class or approver", () => {
		expect(RoleContract.safeParse({ ...contract, dataClasses: ["everything"] }).success).toBe(false);
		expect(RoleContract.safeParse({ ...contract, approvers: ["internet"] }).success).toBe(false);
	});
});

describe("the tenant envelope", () => {
	it("parses a duty run's envelope", () => {
		expect(TenantEnvelope.parse(envelope)).toEqual(envelope);
	});

	it("accepts a service identity instead of a user", () => {
		const service = { orgId: "org:sunrise-bakery", service: "worker:ledger-desk", requestId: "req-1" };
		expect(TenantEnvelope.parse(service).service).toBe("worker:ledger-desk");
	});

	it("rejects a tenant that is not an org identity", () => {
		for (const orgId of ["sunrise-bakery", "org:", "user:nadia"]) {
			expect(TenantEnvelope.safeParse({ ...envelope, orgId }).success).toBe(false);
		}
	});

	it("requires a request id", () => {
		const { requestId, ...rest } = envelope;
		expect(requestId).toBe("req-1");
		expect(TenantEnvelope.safeParse(rest).success).toBe(false);
	});
});

describe("the role manifest", () => {
	it("parses a full manifest", () => {
		const parsed = RoleManifest.parse(manifest);
		expect(parsed.roleContract).toBe("ledger-desk@1.0.0");
		expect(parsed.budget.maxTurns).toBe(12);
	});

	it("names the contract exactly, with a version", () => {
		for (const roleContract of ["ledger-desk", "ledger-desk@", "@1.0.0"]) {
			expect(RoleManifest.safeParse({ ...manifest, roleContract }).success).toBe(false);
		}
	});

	it("rejects a budget with no turns, seconds, cost or daily runs", () => {
		const budget = { maxTurns: 0, maxSeconds: 120, maxCostUsd: 0.25, runsPerDay: 200, approvalThresholdUsd: 0 };
		expect(RoleManifest.safeParse({ ...manifest, budget }).success).toBe(false);
	});

	it("rejects an MCP server with no tools", () => {
		expect(RoleManifest.safeParse({ ...manifest, mcpServers: [{ name: "ledger", tools: [] }] }).success).toBe(false);
	});
});
describe("the JSON Schema snapshot", () => {
	// The same schema gives the TypeScript type, the runtime check and the JSON
	// Schema, so a reviewer can read the published shape in one place.
	it("role contract", () => {
		expect(toJSONSchema(RoleContract, { unrepresentable: "any" })).toMatchSnapshot();
	});
	it("tenant envelope", () => {
		expect(toJSONSchema(TenantEnvelope)).toMatchSnapshot();
	});
	it("role manifest", () => {
		expect(toJSONSchema(RoleManifest)).toMatchSnapshot();
	});
});