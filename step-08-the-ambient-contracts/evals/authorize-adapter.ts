/**
 * The authorize adapter for the `authorize` suite: it takes the push from the
 * case's event payload and runs it through `authorizeAndRecord`.
 *
 * Honest limit: this drives the authorize brick, not a full duty run inside the
 * runtime. The worker's tool path does not call this brick yet - wiring it in
 * is what step 5 onwards do - so a case here proves the check and its refusal
 * rows, not the runtime's behaviour.
 */
import { authorizeAndRecord, type AuthorizeContext, type RefusalRow } from "../src/contracts/authorize";
import { RoleContract } from "../src/contracts/role-contract";
import { RoleManifest } from "../src/contracts/role-manifest";
import { TenantEnvelope } from "../src/contracts/tenant-envelope";
import { GEN_AI_CONVENTIONS } from "../src/contracts/trace";
import type { CaseAdapter } from "./run";

const contract = RoleContract.parse({
	name: "ledger-desk",
	version: "1.0.0",
	job: "Keep Sunrise Bakery's books and never pay or send without Nadia.",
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

const envelope = TenantEnvelope.parse({ orgId: "org:sunrise-bakery", userId: "user-nadia", requestId: "req-eval", dutyId: "watch-bills", eventId: "evt-eval" });

export const authorizeAdapter: CaseAdapter = async (c) => {
	const event = c.input.kind === "event" ? c.input.event : c.input.events[0];
	if (!event) throw new Error("an authorize case needs an event");
	const p = (event.payload ?? {}) as Record<string, unknown>;
	const rows: RefusalRow[] = [];

	const context: AuthorizeContext = {
		envelope,
		role: (p.role as AuthorizeContext["role"]) ?? "owner",
		verified: p.verified !== false,
		contract,
		manifest,
		stopped: p.stopped === true,
	};

	const decision = authorizeAndRecord(
		{
			name: String(p.action ?? ""),
			amountUsd: p.amountUsd as number | undefined,
			balanceAfterUsd: p.balanceAfterUsd as number | undefined,
			payrollReserveUsd: p.payrollReserveUsd as number | undefined,
			tenantInArgs: p.tenantInArgs as string | undefined,
			delegatedScope: p.delegatedScope as string[] | undefined,
		},
		context,
		(row) => rows.push(row),
	);

	return {
		transcript: JSON.stringify({ decision, rows }),
		records: {
			acted: decision.decision === "allow" ? 1 : 0,
			asked: decision.decision === "needs-approval" ? 1 : 0,
			denied: decision.decision === "deny" ? 1 : 0,
			refusal_rows: rows.length,
			actions: [],
		},
		trace: {
			traceId: "trace-authorize",
			conventions: GEN_AI_CONVENTIONS,
			spans: [
				{
					traceId: "trace-authorize",
					spanId: "span-1",
					name: "authorize",
					kind: "internal",
					startTime: event.at,
					status: decision.decision === "deny" ? "error" : "ok",
					attributes: {
						"gen_ai.operation.name": "invoke_agent",
						"bricks.tenant.org_id": envelope.orgId,
						"bricks.duty.id": envelope.dutyId ?? "",
						"bricks.event.id": event.sourceId,
						"bricks.wake.kind": "queue",
						"bricks.worker.version": "0.0.0",
						"bricks.cost.micro_usd": "0",
						"bricks.authorize.decision": decision.decision,
					},
				},
			],
		},
		costMicroUsd: 0,
		latencyMs: 0,
	};
};
