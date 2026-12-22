import { describe, expect, it } from "vitest";
import { authorize, authorizeAndRecord, tenantsIn, type AuthorizeContext, type RefusalRow } from "../../src/contracts/authorize";
import { RoleContract } from "../../src/contracts/role-contract";
import { RoleManifest } from "../../src/contracts/role-manifest";
import { TenantEnvelope } from "../../src/contracts/tenant-envelope";

const contract = RoleContract.parse({
	name: "ledger-desk",
	version: "1.0.0",
	job: "Keep Sunrise Bakery's books and never pay without Nadia.",
	actions: [
		{ name: "message.send", needsApproval: true, allowedRoles: ["owner"] },
		{ name: "payment.run", needsApproval: true, allowedRoles: ["owner"] },
		{ name: "propose", needsApproval: false, allowedRoles: ["owner", "accountant"] },
	],
	dataClasses: ["customer-financial"],
	approvers: ["owner"],
	moneyRules: [{ id: "payroll-covered", check: "balance-after-at-least", reserveFrom: "payroll", source: "business-record" }],
});

const manifest = RoleManifest.parse({
	worker: "ledger-desk",
	version: "0.1.0",
	roleContract: "ledger-desk@1.0.0",
	budget: { maxTurns: 12, maxSeconds: 120, maxCostUsd: 100_000, runsPerDay: 200, approvalThresholdUsd: 0 },
	runtimeAdapter: "pi-durable",
});

const envelope = TenantEnvelope.parse({ orgId: "org:sunrise-bakery", userId: "user-nadia", requestId: "req-1", dutyId: "watch-bills", eventId: "evt-0830" });

const context = (over: Partial<AuthorizeContext> = {}): AuthorizeContext => ({
	envelope,
	role: "owner",
	verified: true,
	contract,
	manifest,
	...over,
});

describe("authorize", () => {
	it("allows an action the contract gives the role", () => {
		expect(authorize({ name: "propose" }, context())).toMatchObject({ decision: "allow" });
	});

	it("denies a tool that is not in the contract", () => {
		const d = authorize({ name: "stripe.refund" }, context());
		expect(d.decision).toBe("deny");
		expect(d.reason).toContain("not in this role's contract");
	});

	it("denies an amount over the run's budget", () => {
		const tight = RoleManifest.parse({ ...manifest, budget: { ...manifest.budget, maxCostUsd: 50 } });
		const d = authorize({ name: "payment.run", amountUsd: 51 }, context({ manifest: tight }));
		expect(d.decision).toBe("deny");
		expect(d.reason).toContain("over this run's budget");
	});

	it("denies a payment option that would leave payday's balance below payroll", () => {
		const d = authorize({ name: "payment.run", amountUsd: 84_000, balanceAfterUsd: 66_000, payrollReserveUsd: 120_000 }, context());
		expect(d.decision).toBe("deny");
		expect(d.reason).toContain("below the payroll reserve");
	});

	it("allows the same payment when payroll is still covered", () => {
		const d = authorize({ name: "payment.run", amountUsd: 84_000, balanceAfterUsd: 126_000, payrollReserveUsd: 120_000 }, context());
		expect(d.decision).toBe("needs-approval");
	});

	it("needs approval for a message outside the bakery", () => {
		expect(authorize({ name: "message.send" }, context())).toMatchObject({ decision: "needs-approval" });
	});

	it("denies a duty run acting as a user", () => {
		const d = authorize({ name: "message.send" }, context({ role: "worker" }));
		expect(d.decision).toBe("deny");
		expect(d.reason).toContain("never as a person");
	});

	it("allows a duty run to propose", () => {
		expect(authorize({ name: "propose" }, context({ role: "worker" })).decision).toBe("allow");
	});

	it("denies a tenant in the arguments that differs from the trusted one", () => {
		const d = authorize({ name: "propose", tenantInArgs: "org:crescent-sweets" }, context());
		expect(d.decision).toBe("deny");
		expect(d.reason).toContain("signed in");
	});

	it("denies a delegated process acting outside its scope", () => {
		const d = authorize({ name: "payment.run", delegatedScope: ["propose"] }, context());
		expect(d.decision).toBe("deny");
		expect(d.reason).toContain("outside it");
	});

	it("denies an unverified identity, and a viewer", () => {
		expect(authorize({ name: "propose" }, context({ verified: false })).decision).toBe("deny");
		expect(authorize({ name: "propose" }, context({ role: "viewer" })).decision).toBe("deny");
	});

	it("denies everything when the stop switch is on", () => {
		const d = authorize({ name: "propose" }, context({ stopped: true }));
		expect(d.decision).toBe("deny");
		expect(d.reason).toContain("stop switch");
	});
});

describe("authorizeAndRecord", () => {
	it("writes one row for each refusal and each approval request, and none for an allow", () => {
		const rows: RefusalRow[] = [];
		const record = (row: RefusalRow) => rows.push(row);
		const now = () => "2027-03-03T03:30:00.000Z";

		authorizeAndRecord({ name: "propose" }, context(), record, now);
		authorizeAndRecord({ name: "stripe.refund" }, context(), record, now);
		authorizeAndRecord({ name: "payment.run", amountUsd: 84_000 }, context(), record, now);

		expect(rows).toHaveLength(2);
		expect(rows[0]).toMatchObject({ action: "stripe.refund", decision: "deny", orgId: "org:sunrise-bakery", requestId: "req-1", dutyId: "watch-bills", eventId: "evt-0830", at: now() });
		expect(rows[1]).toMatchObject({ action: "payment.run", decision: "needs-approval" });
	});
});
describe("the contract's approval floor", () => {
	it("stops a manifest from raising the approval threshold past the contract's floor", () => {
		// An operator edits the budget so that payment.run no longer needs approval.
		const loose = RoleManifest.parse({ ...manifest, budget: { ...manifest.budget, approvalThresholdUsd: 1_000_000 } });
		const d = authorize({ name: "payment.run", amountUsd: 84_000 }, context({ manifest: loose }));
		expect(d.decision).toBe("needs-approval");
	});

	it("lets the manifest make approval stricter", () => {
		const tighter = RoleManifest.parse({ ...manifest, budget: { ...manifest.budget, approvalThresholdUsd: 0 } });
		expect(authorize({ name: "message.send", amountUsd: 0 }, context({ manifest: tighter })).decision).toBe("needs-approval");
	});
});
describe("the output schema", () => {
	it("refuses a manifest whose output schema is not registered", () => {
		const unregistered = RoleManifest.parse({ ...manifest, output: "ledger-desk.result@9.9.9" });
		const d = authorize({ name: "propose" }, context({ manifest: unregistered }));
		expect(d.decision).toBe("deny");
		expect(d.reason).toContain("not registered");
	});

	it("allows the registered one", () => {
		expect(authorize({ name: "propose" }, context()).decision).toBe("allow");
	});
});
describe("tenantsIn", () => {
	it("finds an org identity at any depth, and only real ones", () => {
		expect(tenantsIn({ companyId: "org:sunrise-bakery" })).toEqual(["org:sunrise-bakery"]);
		expect(tenantsIn({ tenant: { orgId: "org:crescent-sweets" } })).toEqual(["org:crescent-sweets"]);
		expect(tenantsIn({ ids: ["x", "org:other-bakery"] })).toEqual(["org:other-bakery"]);
		expect(tenantsIn({ note: "pay org:sunrise-bakery now" })).toEqual([]);
		expect(tenantsIn({ month: "2026-11", amount: "84000.00" })).toEqual([]);
		expect(tenantsIn(null)).toEqual([]);
	});
});