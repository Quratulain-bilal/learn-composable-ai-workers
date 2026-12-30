import { describe, expect, it } from "vitest";
import {
	Duty,
	Event,
	checkDutyAgainstContract,
	intakeKey,
	slotEventId,
} from "../../src/contracts/duty";
import {
	Budget,
	Principal,
	checkBudget,
	type SpentSoFar,
} from "../../src/contracts/principal";
import {
	ApprovalEvidence,
	Contact,
	InterruptionPolicy,
	checkApproval,
	decideInterruption,
	inQuietHours,
	type ApprovalEvidence as Evidence,
} from "../../src/contracts/human";

const duty = {
	id: "morning-brief",
	version: 3,
	company: "org:sunrise-bakery",
	owner: "Nadia Hussain",
	trigger: { kind: "schedule", cron: "30 7 * * 1-5" },
	actions: ["ask_books", "list_transactions"],
	interruption: "interrupt",
	caps: { runsPerDay: 4, alertsPerDay: 2 },
	status: "active",
	signedBy: "Nadia Hussain",
} as const;

const event = {
	source: "email",
	sender: "metroflour.example.com",
	verified: true,
	company: "org:sunrise-bakery",
	eventId: "msg-0800",
	type: "supplier.email",
	receivedAt: "2027-03-03T08:00:05+05:00",
	occurredAt: "2027-03-03T08:00:00+05:00",
	payload: { subject: "terms" },
} as const;

describe("the duty contract", () => {
	it("parses an active duty", () => {
		expect(Duty.parse(duty).id).toBe("morning-brief");
	});

	it("refuses a duty action outside the Role Contract, with a reason", () => {
		const widened = Duty.parse({ ...duty, actions: ["ask_books", "payment.run"] });
		const check = checkDutyAgainstContract(widened, ["ask_books", "list_transactions", "message.send"]);
		expect(check.ok).toBe(false);
		expect(check.reason).toContain("payment.run");
		expect(check.reason).toContain("Role Contract");
	});

	it("accepts a duty inside the contract", () => {
		expect(checkDutyAgainstContract(Duty.parse(duty), ["ask_books", "list_transactions"]).ok).toBe(true);
	});

	it("refuses a worker-proposed duty that is active", () => {
		const proposed = Duty.parse({ ...duty, status: "active", proposedBy: "worker", signedBy: "Nadia" });
		expect(checkDutyAgainstContract(proposed, ["ask_books"]).ok).toBe(false);
	});

	it("requires a proposer on a proposed duty, and a signer on an active one", () => {
		expect(Duty.safeParse({ ...duty, status: "proposed" }).success).toBe(false);
		const { signedBy, ...unsigned } = duty;
		expect(signedBy).toBe("Nadia Hussain");
		expect(Duty.safeParse({ ...unsigned, status: "active" }).success).toBe(false);
	});
});

describe("the event contract", () => {
	it("parses an event", () => {
		expect(Event.parse(event).company).toBe("org:sunrise-bakery");
	});

	it("rejects a company that is not an org identity", () => {
		expect(Event.safeParse({ ...event, company: "sunrise-bakery" }).success).toBe(false);
	});

	it("keys intake on company, duty and event ID only", () => {
		const e = Event.parse(event);
		expect(intakeKey(e, "morning-brief")).toBe("org:sunrise-bakery|morning-brief|msg-0800");
		// The same event at another bakery is another key, so it makes its own task.
		expect(intakeKey({ ...e, company: "org:crescent-sweets" }, "morning-brief")).not.toBe(intakeKey(e, "morning-brief"));
	});

	it("gives a scheduled slot a deterministic ID, so a cron firing twice makes one task", () => {
		expect(slotEventId("morning-brief", "2027-03-03")).toBe("schedule:morning-brief:2027-03-03");
		expect(slotEventId("morning-brief", "2027-03-03")).toBe(slotEventId("morning-brief", "2027-03-03"));
	});
});

describe("the principal and budget contracts", () => {
	const principal = {
		workerId: "worker-ledger-desk",
		company: "org:sunrise-bakery",
		displayName: "Ledger Desk",
		address: "ledger-desk@sunrise-bakery.example.com",
		roleContractVersion: "ledger-desk@1.0.0",
		accountablePerson: "Nadia Hussain",
	};

	const budget = Budget.parse({
		perTask: { maxCostUsd: 0.25, maxTurns: 12, maxSeconds: 120 },
		perDutyPerDay: { maxCostUsd: 1, maxRuns: 50 },
		perCompanyPerMonth: { maxCostUsd: 20 },
		counts: ["model_call", "browser_session", "computer_time", "paid_service"],
	});

	const spent: SpentSoFar = { taskUsd: 0.2, dutyTodayUsd: 0.5, dutyTodayRuns: 5, companyMonthUsd: 5 };

	it("parses a principal, and rejects a version that is not name@x.y.z", () => {
		expect(Principal.parse(principal).address).toContain("ledger-desk@");
		expect(Principal.safeParse({ ...principal, roleContractVersion: "1.0.0" }).success).toBe(false);
	});

	it("stops the spend that would pass the task limit, and names it", () => {
		const check = checkBudget(budget, { amountUsd: 0.1 }, spent);
		expect(check.allowed).toBe(false);
		expect(check.reason).toContain("task");
	});

	it("stops on the duty's daily cost and its run count", () => {
		const spentDuty: SpentSoFar = { taskUsd: 0, dutyTodayUsd: 0.95, dutyTodayRuns: 1, companyMonthUsd: 0 };
		expect(checkBudget(budget, { amountUsd: 0.1 }, spentDuty).allowed).toBe(false);
		const spentRuns: SpentSoFar = { taskUsd: 0, dutyTodayUsd: 0, dutyTodayRuns: 50, companyMonthUsd: 0 };
		expect(checkBudget(budget, { amountUsd: 0.01 }, spentRuns).reason).toContain("run");
	});

	it("stops on the company's monthly limit", () => {
		const spentCompany: SpentSoFar = { taskUsd: 0, dutyTodayUsd: 0, dutyTodayRuns: 0, companyMonthUsd: 19.99 };
		const check = checkBudget(budget, { amountUsd: 0.1 }, spentCompany);
		expect(check.allowed).toBe(false);
		expect(check.reason).toContain("month");
	});

	it("allows a spend inside every limit", () => {
		expect(checkBudget(budget, { amountUsd: 0.01 }, { taskUsd: 0, dutyTodayUsd: 0, dutyTodayRuns: 0, companyMonthUsd: 0 })).toEqual({ allowed: true });
	});
});

describe("the human contracts", () => {
	const policy = InterruptionPolicy.parse({
		urgent: ["money-at-risk", "supplier-conflict"],
		quietHours: { start: "20:00", end: "07:00", timeZone: "Asia/Karachi" },
		mayBreakQuietFor: ["safety"],
		dailyCap: 3,
	});

	const contact = Contact.parse({
		company: "org:sunrise-bakery",
		person: "Nadia Hussain",
		roles: ["owner"],
		intents: ["INFORM", "COLLECT", "AUTHORIZE"],
		channels: [{ channel: "whatsapp", consentedAt: "2026-12-01" }],
		dataClasses: ["customer-financial", "personal"],
		authentication: [
			{ upToUsd: 10_000, method: "link" },
			{ upToUsd: 100_000, method: "passkey" },
			{ upToUsd: 10_000_000, method: "passkey+one-time-code" },
		],
	});

	it("rejects a contact with no company, no consent date, or AUTHORIZE with no authentication", () => {
		const { company, ...noCompany } = contact;
		expect(company).toBe("org:sunrise-bakery");
		expect(Contact.safeParse(noCompany).success).toBe(false);
		expect(Contact.safeParse({ ...contact, channels: [{ channel: "whatsapp" }] }).success).toBe(false);
		expect(Contact.safeParse({ ...contact, authentication: [] }).success).toBe(false);
	});

	it("rejects authentication bands that go down", () => {
		expect(Contact.safeParse({ ...contact, authentication: [{ upToUsd: 1000, method: "passkey" }, { upToUsd: 10, method: "link" }] }).success).toBe(false);
	});

	it("knows quiet hours across midnight", () => {
		expect(inQuietHours(policy.quietHours, "23:30")).toBe(true);
		expect(inQuietHours(policy.quietHours, "03:00")).toBe(true);
		expect(inQuietHours(policy.quietHours, "07:00")).toBe(false);
		expect(inQuietHours(policy.quietHours, "13:00")).toBe(false);
	});

	it("decides interrupt, digest or quiet by code", () => {
		const at = (over = {}) => ({ status: "completed" as const, material: true, needsDecision: true, safety: false, localTime: "09:00", sentToday: 0, ...over });
		expect(decideInterruption(policy, at())).toBe("interrupt");
		expect(decideInterruption(policy, at({ status: "quiet" }))).toBe("quiet");
		expect(decideInterruption(policy, at({ needsDecision: false }))).toBe("digest");
		// A material event in quiet hours waits for the digest.
		expect(decideInterruption(policy, at({ localTime: "23:00" }))).toBe("digest");
		// Safety may break quiet hours.
		expect(decideInterruption(policy, at({ localTime: "23:00", safety: true }))).toBe("interrupt");
		// The cap holds.
		expect(decideInterruption(policy, at({ sentToday: 3 }))).toBe("digest");
		// A quiet day sends nothing.
		expect(decideInterruption(policy, at({ status: "quiet", material: false, needsDecision: false }))).toBe("quiet");
	});

	const evidence: Evidence = ApprovalEvidence.parse({
		person: "Nadia Hussain",
		method: "passkey",
		at: "2027-03-03T08:20:00+05:00",
		nonce: "n-1",
		expiresAt: "2027-03-04T08:20:00+05:00",
		revision: 2,
		actionHash: "sha256:aa",
		signature: "sig-from-nadias-key",
	});

	const action = { revision: 2, actionHash: "sha256:aa", amountUsd: 84_000 };
	const deps = {
		now: "2027-03-03T08:25:00+05:00",
		usedNonces: [] as string[],
		verifySignature: (e: Evidence) => e.signature === "sig-from-nadias-key",
		contact,
	};

	it("accepts valid evidence for the same revision and action", () => {
		expect(checkApproval(evidence, action, deps)).toEqual({ ok: true, reason: "the approval is valid for this action" });
	});

	it("refuses expired, used, wrong-revision, wrong-action and wrong-key evidence", () => {
		expect(checkApproval(evidence, action, { ...deps, now: "2027-03-05T00:00:00+05:00" }).reason).toContain("expired");
		expect(checkApproval(evidence, action, { ...deps, usedNonces: ["n-1"] }).reason).toContain("already used");
		expect(checkApproval(evidence, { ...action, revision: 3 }, deps).reason).toContain("revision");
		expect(checkApproval(evidence, { ...action, actionHash: "sha256:bb" }, deps).reason).toContain("different action");
		expect(checkApproval(evidence, action, { ...deps, verifySignature: () => false }).reason).toContain("signature");
	});

	it("refuses a weak method for a large amount", () => {
		const weak = ApprovalEvidence.parse({ ...evidence, method: "link" });
		expect(checkApproval(weak, action, deps).reason).toContain("needs");
	});

	it("voids an approval given at 08:20 when the 08:30 debit moves the revision", () => {
		const check = checkApproval(evidence, { ...action, revision: 3 }, deps);
		expect(check.ok).toBe(false);
	});
});
