import { RoleContract } from "../contracts/role-contract";
import { RoleManifest } from "../contracts/role-manifest";
import { TOOL_REGISTRY, modelVisibleToolNames, toolNames, type ToolRole } from "../tools/registry";

/**
 * The Role Contract and the manifest the worker runs under, as objects.
 *
 * The contract's action list is **generated from the tool registry**: a tool
 * cannot exist without a contract entry, and an entry cannot exist without a
 * tool. The manifest is the operational half - budget and adapter - which a
 * company or plan negotiates without re-signing anything.
 */

/** The people-roles a tool's role maps onto. */
const rolesFor = (role: ToolRole): Array<"owner" | "accountant" | "viewer"> =>
	role === "owner"
		? ["owner"]
		: role === "reviewer"
			? ["owner", "accountant"]
			: ["owner", "accountant", "viewer"];

export const ROLE_CONTRACT = RoleContract.parse({
	name: "ledger-desk",
	version: "1.0.0",
	job: "Keep Sunrise Bakery's books - watch bills, prepare the morning brief, chase what is missing - and never pay or send without Nadia.",
	// Every tool the MCP server can call, screen-only ones included: a hidden
	// tool is still callable, so it still needs a contract entry.
	actions: toolNames.map((name) => ({
		name,
		needsApproval: !TOOL_REGISTRY[name].readOnly,
		allowedRoles: rolesFor(TOOL_REGISTRY[name].role),
	})),
	dataClasses: ["public", "customer-financial", "personal"],
	approvers: ["owner"],
	moneyRules: [
		{ id: "payroll-covered", check: "balance-after-at-least", reserveFrom: "payroll", source: "business-record" },
	],
	stopConditions: ["stop_switch", "budget_exhausted"],
});

export const ROLE_MANIFEST = RoleManifest.parse({
	worker: "ledger-desk",
	version: "0.1.0",
	roleContract: "ledger-desk@1.0.0",
	duties: [
		"morning-brief",
		"watch-bills",
		"chase-missing",
		"keep-close-moving",
		// Step 9's two: the browser reads the supplier statement, the computer
		// prepares the close workbook. Records live in duties/.
		"fetch-supplier-statement",
		"prepare-close-workbook",
	],
	skills: [
		{ name: "bank-statement-parser", version: "1.0.0" },
		{ name: "ledger-desk-business-or-personal", version: "1.0.0" },
	],
	mcpServers: [{ name: "ledger", tools: [...modelVisibleToolNames()] }],
	memorySet: "ledger-desk-memories@1",
	modelPolicy: "placeholder",
	budget: {
		maxTurns: 12,
		maxSeconds: 120,
		maxCostUsd: 0.25,
		runsPerDay: 200,
		// The contract's floor is 0, so this can only make approval stricter.
		approvalThresholdUsd: 0,
	},
	output: "ledger-desk.result@1.0.0",
	runtimeAdapter: "pi-durable",
});

// --- Shifa Physio Billing Desk (Step 15) ---
export const SHIFA_ROLE_CONTRACT = RoleContract.parse({
	name: "shifa-physio-billing",
	version: "1.0.0",
	job: "Draft clinic billing claims, match remittances, flag short payments; never send claims or write off short payments.",
	actions: [
		{ name: "draft_claim", needsApproval: false, allowedRoles: ["owner"] },
		{ name: "match_remittance", needsApproval: false, allowedRoles: ["owner"] },
		{ name: "flag_short_payment", needsApproval: false, allowedRoles: ["owner"] },
		{ name: "request_approval", needsApproval: false, allowedRoles: ["owner"] },
		{ name: "read_records", needsApproval: false, allowedRoles: ["owner", "accountant", "viewer"] },
		{ name: "send_claim", needsApproval: true, allowedRoles: ["owner"] },
		{ name: "write_off_short_payment", needsApproval: true, allowedRoles: ["owner"] },
	],
	dataClasses: ["claim-metadata", "remittance", "billing-amount", "schedule"],
	approvers: ["owner"],
	moneyRules: [],
	stopConditions: ["stop_switch", "budget_exhausted"],
});

export const SHIFA_ROLE_MANIFEST = RoleManifest.parse({
	worker: "shifa-physio-billing",
	version: "1.0.0",
	roleContract: "shifa-physio-billing@1.0.0",
	duties: ["submit-panel-claims", "match-remittances"],
	skills: [{ name: "clinic-claims-triage", version: "1.0.0" }],
	mcpServers: [{ name: "records", tools: ["files.read", "claims.list", "remittances.list", "draft.create", "approvals.request"] }],
	memorySet: "shifa-physio-billing-memories@1",
	modelPolicy: "models/default.yaml",
	budget: {
		maxTurns: 12,
		maxSeconds: 120,
		maxCostUsd: 0.25,
		runsPerDay: 200,
		approvalThresholdUsd: 0,
	},
	output: "shifa-physio-billing.result@1.0.0",
	runtimeAdapter: "pi-durable",
});

/** Worker contracts/manifests by companyId. */
const WORKERS: Record<string, { contract: typeof ROLE_CONTRACT; manifest: typeof ROLE_MANIFEST }> = {
	"org:shifa-physio": { contract: SHIFA_ROLE_CONTRACT, manifest: SHIFA_ROLE_MANIFEST },
	"org:shifa-physio-north": { contract: SHIFA_ROLE_CONTRACT, manifest: SHIFA_ROLE_MANIFEST },
};

/** Get the contract/manifest for a company. Falls back to ledger-desk. */
export function workerFor(companyId: string): { contract: typeof ROLE_CONTRACT; manifest: typeof ROLE_MANIFEST } {
	return WORKERS[companyId] ?? { contract: ROLE_CONTRACT, manifest: ROLE_MANIFEST };
}
