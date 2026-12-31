/**
 * Step 37: the Stripe webhook - payment happens outside the AI, and this is
 * how Stripe tells our server about it. The server writes the company's plan;
 * every call then reads it in the paid check.
 *
 * The mapping is a pure function so it is tested without Stripe's network:
 * see `planUpdateForEvent`.
 */

import type { CompanyPlan } from "./index.ts";

export type StripeLikeEvent = {
  type: string;
  data: { object: Record<string, unknown> };
};

export interface PlanUpdate {
  companyId: string;
  patch: Partial<CompanyPlan>;
}

const GRACE_DAYS = 7;

/**
 * Map a Stripe event to a plan change. Returns null for events that do not
 * change a plan (the caller acknowledges them anyway).
 */
export function planUpdateForEvent(
  event: StripeLikeEvent,
  now: Date = new Date(),
): PlanUpdate | null {
  const obj = event.data.object;
  const companyId = String(
    (obj.metadata as Record<string, string> | undefined)?.companyId ?? "",
  );
  if (!companyId) return null;
  const graceEndsAt = new Date(
    now.getTime() + GRACE_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();

  switch (event.type) {
    case "checkout.session.completed":
    case "customer.subscription.created":
    case "invoice.payment_succeeded":
      return { companyId, patch: { plan: "standard", status: "active" } };
    case "invoice.payment_failed":
      return { companyId, patch: { status: "past_due", graceEndsAt } };
    case "customer.subscription.deleted":
      return { companyId, patch: { plan: "none", status: "canceled" } };
    default:
      return null;
  }
}
