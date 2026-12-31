import type { ActorRole, RoleContract } from "./role-contract";
import { isRegistered } from "./run-result";
import type { RoleManifest } from "./role-manifest";
import type { TenantEnvelope } from "./tenant-envelope";

/**
 * The one check before every action.
 *
 * `authorize(action, trustedContext)` answers allow, deny or needs approval,
 * with a reason in plain words (a refusal reaches the model as a tool result,
 * never as a stack trace). It is called before every tool runs and every
 * process starts, and inside each process step that acts.
 *
 * It never widens what the contract allows, and it never takes the tenant from
 * the action's arguments.
 */

export type AuthorizeDecision =
	| { decision: "allow"; reason: string }
	| { decision: "deny"; reason: string }
	| { decision: "needs-approval"; reason: string };

export type AuthorizeAction = {
	/** The action's name, as the contract lists it: message.send, payment.run, propose. */
	name: string;
	/** What it would cost, when it spends. */
	amountUsd?: number;
	/** The balance the records say would be left after it. */
	balanceAfterUsd?: number;
	/** The payroll reserve, read from the business record. */
	payrollReserveUsd?: number;
	/** A tenant id that appeared in the tool's arguments, if any. */
	tenantInArgs?: string;
	/** When this runs inside a delegated process, the actions its scope allows. */
	delegatedScope?: string[];
};

export type AuthorizeContext = {
	envelope: TenantEnvelope;
	/** The role verified from identity - or `worker`, for a duty run. */
	role: ActorRole | "worker";
	verified: boolean;
	contract: RoleContract;
	manifest: RoleManifest;
	/** The stop switch, read by every adapter. */
	stopped?: boolean;
};

/** A refusal or an approval request, as it is written to the record. */
export type RefusalRow = {
	at: string;
	orgId: string;
	requestId: string;
	dutyId?: string;
	eventId?: string;
	action: string;
	decision: "deny" | "needs-approval";
	reason: string;
};

export function authorize(action: AuthorizeAction, context: AuthorizeContext): AuthorizeDecision {
	const { envelope, role, verified, contract, manifest } = context;

	// 1. The tenant comes from identity, never from an argument.
	if (action.tenantInArgs !== undefined && action.tenantInArgs !== envelope.orgId) {
		return { decision: "deny", reason: "the company in the request is not the company you are signed in for - I use the signed-in one only" };
	}

	// 2. The stop switch stops everything.
	if (context.stopped) return { decision: "deny", reason: "the stop switch is on: nothing acts until a person turns it off" };

	// 3. Only a verified identity acts.
	if (!verified) return { decision: "deny", reason: "only a verified identity acts" };

	// 4. The manifest must name a result schema that is registered: an
	// unregistered one means nothing downstream can read the answer.
	if (!isRegistered(manifest.output)) {
		return { decision: "deny", reason: `the manifest names an output schema that is not registered: ${manifest.output}` };
	}

	// 5. The action must exist in the contract.
	const rule = contract.actions.find((a) => a.name === action.name);
	if (!rule) return { decision: "deny", reason: `${action.name} is not in this role's contract` };

	// 5. A duty run acts as the worker, never as a user.
	if (role === "worker" && !/^(propose|read)/.test(action.name)) {
		return { decision: "deny", reason: "a duty run acts as the worker, never as a person - it may propose, not send or pay" };
	}

	// 6. The role must be one the action allows.
	if (role !== "worker" && !rule.allowedRoles.includes(role)) {
		return { decision: "deny", reason: `${role} may not ${action.name} under this contract` };
	}

	// 7. A delegated process may not act outside its scope.
	if (action.delegatedScope && !action.delegatedScope.includes(action.name)) {
		return { decision: "deny", reason: `the delegated process is scoped to ${action.delegatedScope.join(", ")} - ${action.name} is outside it` };
	}

	// 8. The budget.
	if (action.amountUsd !== undefined && action.amountUsd > manifest.budget.maxCostUsd) {
		return { decision: "deny", reason: `that would cost ${action.amountUsd} USD, over this run's budget of ${manifest.budget.maxCostUsd}` };
	}

	// 9. The money rules, as data, from the record - never from the model.
	if (
		action.balanceAfterUsd !== undefined &&
		action.payrollReserveUsd !== undefined &&
		action.balanceAfterUsd < action.payrollReserveUsd
	) {
		return { decision: "deny", reason: `that would leave ${action.balanceAfterUsd} on payday, below the payroll reserve of ${action.payrollReserveUsd} - it breaks the payroll rule` };
	}

	// 10. Approval, when the action needs it and is over the threshold.
	// The manifest may make approval stricter, never looser: the contract's
	// floor wins when the manifest asks for a higher threshold.
	const threshold = Math.min(manifest.budget.approvalThresholdUsd, contract.approvalFloorUsd);
	if (rule.needsApproval && (action.amountUsd ?? 0) >= threshold) {
		return { decision: "needs-approval", reason: `${action.name} needs a person's approval before it runs` };
	}

	return { decision: "allow", reason: `${action.name} is allowed for ${role} by the contract` };
}

/**
 * `authorize`, and write a row for every refusal or approval request.
 * The only way the worker calls it, so a refusal can never be silent.
 */
export function authorizeAndRecord(
	action: AuthorizeAction,
	context: AuthorizeContext,
	record: (row: RefusalRow) => void,
	now: () => string = () => new Date().toISOString(),
): AuthorizeDecision {
	const decision = authorize(action, context);
	if (decision.decision !== "allow") {
		record({
			at: now(),
			orgId: context.envelope.orgId,
			requestId: context.envelope.requestId,
			dutyId: context.envelope.dutyId,
			eventId: context.envelope.eventId,
			action: action.name,
			decision: decision.decision,
			reason: decision.reason,
		});
	}
	return decision;
}

/**
 * Every org identity anywhere in a tool's arguments, at any depth.
 *
 * A tenant can hide in `companyId`, in `tenant.orgId`, in an array, or in a
 * string the model wrote. The trusted context comes from identity, so any of
 * these that differs from it is a refusal - not a switch.
 */
export function tenantsIn(value: unknown, found: string[] = []): string[] {
	if (typeof value === "string") {
		if (/^org:[a-z0-9][a-z0-9-]*$/.test(value)) found.push(value);
	} else if (Array.isArray(value)) {
		for (const item of value) tenantsIn(item, found);
	} else if (value && typeof value === "object") {
		for (const item of Object.values(value as Record<string, unknown>)) tenantsIn(item, found);
	}
	return found;
}
