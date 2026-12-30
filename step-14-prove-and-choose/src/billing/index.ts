/**
 * Step 37: billing - the paid check and metering of accepted results
 * (book 37.4 and 17.9). The check runs on the server for every call; the
 * payment itself always happens outside the AI, on the plans page.
 *
 * Value and the check live here, never in a prompt or skill file.
 */

import type { UsageRow } from "../usage.ts";

// ---------------------------------------------------------------------------
// Plans
// ---------------------------------------------------------------------------

export type PlanId = "none" | "trial" | "standard";

export interface CompanyPlan {
  companyId: string;
  plan: PlanId;
  status: "active" | "past_due" | "canceled";
  closesIncluded: number;
  closesUsed: number;
  writesIncluded: number;
  writesUsed: number;
  usersLimit: number;
  /** Past-due keeps working (reads and new work) until this instant. */
  graceEndsAt?: string;
}

export interface PlanStore {
  get(companyId: string): CompanyPlan | undefined;
  put(plan: CompanyPlan): void;
}

/** In-memory store for tests and local; the Neon table replaces it later. */
export class MemoryPlanStore implements PlanStore {
  private readonly plans = new Map<string, CompanyPlan>();

  get(companyId: string): CompanyPlan | undefined {
    const p = this.plans.get(companyId);
    return p ? { ...p } : undefined;
  }

  put(plan: CompanyPlan): void {
    this.plans.set(plan.companyId, { ...plan });
  }
}

// ---------------------------------------------------------------------------
// The paid check (server side, every call)
// ---------------------------------------------------------------------------

export type PaidAction = "read" | "start_work" | "write";

export type PaidCheck =
  | { allowed: true }
  | { allowed: false; reason: string; plansUrl: string };

/**
 * Reads are always allowed - a shop can always see its books.
 * New work needs an active plan (or past-due inside the grace week) and
 * room under the plan's limits.
 */
export function checkPaid(
  plan: CompanyPlan,
  action: PaidAction,
  plansUrl: string,
  now: Date = new Date(),
): PaidCheck {
  if (action === "read") return { allowed: true };
  const noPlan = plan.plan === "none" || plan.status === "canceled";
  if (noPlan) {
    return {
      allowed: false,
      reason: "This company has no active plan. Reading the books still works.",
      plansUrl,
    };
  }
  if (plan.status === "past_due") {
    const inGrace = plan.graceEndsAt
      ? now.getTime() < Date.parse(plan.graceEndsAt)
      : false;
    if (!inGrace) {
      return {
        allowed: false,
        reason: "The plan is past due. Reading the books still works.",
        plansUrl,
      };
    }
  }
  if (action === "start_work" && plan.closesUsed >= plan.closesIncluded) {
    return {
      allowed: false,
      reason: `This month's closes are used (${plan.closesUsed}/${plan.closesIncluded}).`,
      plansUrl,
    };
  }
  if (action === "write" && plan.writesUsed >= plan.writesIncluded) {
    return {
      allowed: false,
      reason: `This month's recorded expenses are used (${plan.writesUsed}/${plan.writesIncluded}).`,
      plansUrl,
    };
  }
  return { allowed: true };
}

/** Which paid action a tool needs. Reads stay open for everyone. */
export function paidActionFor(toolName: string): PaidAction {
  switch (toolName) {
    case "start_close":
    case "approve_close":
    case "submit_review":
      return "start_work";
    case "record_expense":
    case "record_sale":
    case "record_udhaar_payment":
    case "record_opening_cash":
    case "answer_question":
    case "post_entries":
    case "save_review_draft":
    case "request_approval":
      return "write";
    default:
      return "read";
  }
}

// ---------------------------------------------------------------------------
// Metering accepted results
// ---------------------------------------------------------------------------

export interface MeterEvent {
  companyId: string;
  /** The accepted result: a close job id or an expense id. Never contents. */
  resultId: string;
  kind: "close" | "expense_write";
  idempotencyKey: string;
}

export interface BillingPort {
  /**
   * Report one accepted result. The idempotency key makes a retry or a
   * double-send charge once: the port returns duplicate for the second.
   */
  reportAcceptedResult(
    event: MeterEvent,
  ): Promise<{ recorded: boolean; duplicate: boolean }>;
  createCredit(input: {
    companyId: string;
    amountMicroUsd: string;
    reason: string;
  }): Promise<{ creditId: string }>;
}

export interface MeterOutcome {
  charged: boolean;
  duplicate: boolean;
}

/**
 * Charge for one usage row, only when a person accepted the result.
 * The idempotency key is derived from the result, so every row of the same
 * result maps to the same charge.
 */
export async function meterAcceptedResult(
  billing: BillingPort,
  row: Pick<UsageRow, "companyId" | "outcome" | "jobId" | "kind" | "correlationId">,
): Promise<MeterOutcome> {
  if (row.outcome !== "accepted") return { charged: false, duplicate: false };
  if (!row.jobId && row.kind !== "close" && row.kind !== "review") {
    return { charged: false, duplicate: false };
  }
  const resultId = row.jobId ?? row.correlationId;
  const kind: MeterEvent["kind"] = row.kind === "close" ? "close" : "expense_write";
  const { recorded, duplicate } = await billing.reportAcceptedResult({
    companyId: row.companyId,
    resultId,
    kind,
    idempotencyKey: `result:${row.companyId}:${resultId}`,
  });
  return { charged: recorded, duplicate };
}

// ---------------------------------------------------------------------------
// Disputes and credits
// ---------------------------------------------------------------------------

export interface Dispute {
  resultId: string;
  companyId: string;
  reason: string;
  status: "open" | "upheld" | "rejected";
}

export function openDispute(
  resultId: string,
  reason: string,
  companyId = "",
): Dispute {
  return { resultId, companyId, reason, status: "open" };
}

/**
 * Uphold a dispute: issue a credit for the charge and mark the result
 * rejected so the same result can never be charged again.
 */
export async function upholdDispute(
  billing: BillingPort,
  dispute: Dispute,
  companyId: string,
  amountMicroUsd: string,
): Promise<{ creditId: string; resultStatus: "rejected" }> {
  const { creditId } = await billing.createCredit({
    companyId,
    amountMicroUsd,
    reason: `Dispute upheld: ${dispute.resultId}`,
  });
  dispute.status = "upheld";
  return { creditId, resultStatus: "rejected" };
}

// ---------------------------------------------------------------------------
// Fake adapter for tests (the Stripe adapter is stripe.ts)
// ---------------------------------------------------------------------------

export class FakeBillingPort implements BillingPort {
  readonly events: MeterEvent[] = [];
  readonly credits: Array<{ companyId: string; amountMicroUsd: string; reason: string; creditId: string }> = [];
  private readonly seen = new Map<string, MeterEvent>();

  async reportAcceptedResult(
    event: MeterEvent,
  ): Promise<{ recorded: boolean; duplicate: boolean }> {
    if (this.seen.has(event.idempotencyKey)) {
      return { recorded: false, duplicate: true };
    }
    this.seen.set(event.idempotencyKey, event);
    this.events.push(event);
    return { recorded: true, duplicate: false };
  }

  async createCredit(input: {
    companyId: string;
    amountMicroUsd: string;
    reason: string;
  }): Promise<{ creditId: string }> {
    const creditId = `credit-${this.credits.length + 1}`;
    this.credits.push({ ...input, creditId });
    return { creditId };
  }

  eventsFor(companyId: string): MeterEvent[] {
    return this.events.filter((e) => e.companyId === companyId);
  }

  creditsFor(companyId: string): typeof this.credits {
    return this.credits.filter((c) => c.companyId === companyId);
  }
}
