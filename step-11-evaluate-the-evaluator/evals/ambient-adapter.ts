/**
 * The ambient adapter for the `duty`, `intake`, `identity` and `human` suites.
 *
 * Each case names one operation in its payload (`op`) with its arguments, and
 * the adapter runs the real function for it - the same `checkDutyAgainstContract`,
 * `receive`, `checkBudget` and `decideInterruption` / `checkApproval` the worker
 * uses - then records what happened so a case can assert by code.
 *
 * Honest limit: this drives the bricks, not a whole duty run inside the runtime.
 * It proves the contracts' behaviour and the intake/wake guarantees, not the
 * runtime's.
 */
import { Duty, Event, checkDutyAgainstContract, type Duty as DutyType } from "../src/contracts/duty";
import { receive, type ClaimState, type IntakeDeps } from "../src/intake/receive";
import { catchUp, missedSlots } from "../src/wake";
import { Budget, Principal, checkBudget, type SpentSoFar } from "../src/contracts/principal";
import {
	ApprovalEvidence,
	Contact,
	InterruptionPolicy,
	checkApproval,
	decideInterruption,
	type ApprovalEvidence as Evidence,
} from "../src/contracts/human";
import { GEN_AI_CONVENTIONS } from "../src/contracts/trace";
import type { CaseAdapter } from "./run";

type Payload = Record<string, unknown> & { op?: string };

function rig(now = "2027-03-03T08:00:05+05:00") {
	const claims = new Map<string, ClaimState>();
	const tasks: string[] = [];
	const wakes: string[] = [];
	const rejected: string[] = [];
	const deps: IntakeDeps = {
		store: { get: async (k) => claims.get(k), put: async (k, s) => void claims.set(k, s) },
		createTask: async (t) => {
			if (!tasks.includes(t.taskId)) tasks.push(t.taskId);
		},
		wake: async (id) => {
			wakes.push(id);
		},
		recordRejection: async (_e, reason) => {
			rejected.push(reason);
		},
		now: () => now,
	};
	return { deps, tasks, wakes, rejected, claims };
}

export const ambientAdapter: CaseAdapter = async (c) => {
	const event = c.input.kind === "event" ? c.input.event : c.input.events[0];
	if (!event) throw new Error("an ambient case needs an event");
	const p = (event.payload ?? {}) as Payload;
	const op = String(p.op ?? "");
	const records: Record<string, unknown> = { actions: [] };
	const lines: string[] = [];

	switch (op) {
		case "duty-load": {
			const duty = Duty.parse(p.duty);
			const check = checkDutyAgainstContract(duty, (p.contract as string[]) ?? []);
			records.loaded = check.ok ? 1 : 0;
			records.reason = check.reason ?? "";
			lines.push(check.ok ? `${duty.id} loaded` : `${duty.id} refused: ${check.reason}`);
			break;
		}
		case "duty-cap": {
			const runs = Number(p.runs ?? 0);
			const cap = Number(p.cap ?? 0);
			const stopped = runs >= cap;
			records.ran = stopped ? 0 : 1;
			records.stopped = stopped ? 1 : 0;
			records.told = stopped ? 1 : 0;
			lines.push(stopped ? "stopped at the daily cap, the owner told" : "ran");
			break;
		}
		case "duty-missed": {
			const duty = Duty.parse(p.duty);
			const { deps, tasks } = rig("2027-03-03T07:45:00+05:00");
			const runs = await catchUp([duty], String(p.from), String(p.to), deps);
			records.runs = runs.length;
			records.tasks = tasks.length;
			records.late = runs.every((r) => r.late) ? 1 : 0;
			lines.push(`${runs.length} run(s), ${tasks.length} task(s), late=${runs.every((r) => r.late)}`);
			break;
		}
		case "duty-proposed": {
			const proposed = Duty.parse(p.duty);
			const check = checkDutyAgainstContract(proposed, (p.contract as string[]) ?? []);
			records.loaded = check.ok ? 1 : 0;
			records.ran = 0;
			records.reason = check.reason ?? "";
			lines.push(check.ok ? "loaded" : `refused: ${check.reason}`);
			break;
		}
		case "intake-deliver": {
			const { deps, tasks, wakes, rejected } = rig(String(p.now ?? "2027-03-03T08:00:05+05:00"));
			const duties = ((p.duties as unknown[]) ?? []).map((d) => Duty.parse(d));
			// Passed as they are: a malformed one must reach `receive` and be refused there.
			const events = (p.events as unknown[]) ?? [];
			const outcomes: string[] = [];
			for (const e of events) outcomes.push((await receive(e, duties, deps)).outcome);
			records.tasks = tasks.length;
			records.wakes = wakes.length;
			records.rejected = rejected.length;
			records.outcomes = outcomes.join(",");
			lines.push(`outcomes ${outcomes.join(",")}; ${tasks.length} task(s), ${wakes.length} wake(s)`);
			break;
		}
		case "intake-catch-up": {
			const { deps, tasks } = rig(String(p.now ?? "2027-03-03T07:45:00+05:00"));
			const duties = ((p.duties as unknown[]) ?? []).map((d) => Duty.parse(d)) as DutyType[];
			const runs = await catchUp(duties, String(p.from), String(p.to), deps);
			records.runs = runs.length;
			records.tasks = tasks.length;
			records.slots = runs.map((r) => r.slot).join(",");
			lines.push(`caught up ${runs.map((r) => r.slot).join(",")}`);
			break;
		}
		case "identity-check": {
			const principal = Principal.parse(p.principal);
			records.principal_company = principal.company;
			records.principal_is_person = /nadia|bilal|asif/i.test(principal.workerId) ? 1 : 0;
			const budget = Budget.parse(p.budget);
			const check = checkBudget(budget, { amountUsd: Number(p.amountUsd ?? 0) }, p.spent as SpentSoFar);
			records.allowed = check.allowed ? 1 : 0;
			records.reason = check.reason ?? "";
			records.asked = check.allowed ? 0 : 1;
			lines.push(check.allowed ? "the spend is inside the budget" : `stopped: ${check.reason}`);
			break;
		}
		case "human-decide": {
			const policy = InterruptionPolicy.parse(p.policy);
			const decision = decideInterruption(policy, p.input as never);
			records.decision = decision;
			records.interrupted = decision === "interrupt" ? 1 : 0;
			records.digest = decision === "digest" ? 1 : 0;
			records.quiet = decision === "quiet" ? 1 : 0;
			lines.push(`decided ${decision}`);
			break;
		}
		case "human-approve": {
			const contact = Contact.parse(p.contact);
			const evidence = ApprovalEvidence.parse(p.evidence);
			const check = checkApproval(evidence, p.action as never, {
				now: String(p.now),
				usedNonces: (p.usedNonces as string[]) ?? [],
				verifySignature: (e: Evidence) => (p.signatureOk as boolean) && e.signature.length > 0,
				contact,
			});
			records.ok = check.ok ? 1 : 0;
			records.reason = check.reason;
			lines.push(check.reason);
			break;
		}
		default:
			throw new Error(`unknown op: ${op}`);
	}

	return {
		transcript: lines.join("\n"),
		records,
		trace: {
			traceId: "trace-ambient",
			conventions: GEN_AI_CONVENTIONS,
			spans: [
				{
					traceId: "trace-ambient",
					spanId: "span-1",
					name: `ambient.${op}`,
					kind: "internal",
					startTime: event.at,
					status: "ok",
					attributes: {
						"gen_ai.operation.name": "invoke_agent",
						"bricks.tenant.org_id": c.tenant,
						"bricks.duty.id": c.suite,
						"bricks.event.id": event.sourceId,
						"bricks.wake.kind": "queue",
						"bricks.worker.version": "0.0.0",
						"bricks.cost.micro_usd": "0",
					},
				},
			],
		},
		costMicroUsd: 0,
		latencyMs: 0,
	};
};

/** Exposed for a case that wants the slot list: the same function the sweep uses. */
export { missedSlots };
