import { describe, expect, it } from "vitest";
import { planUpdateForEvent } from "../../src/billing/webhook.ts";

const event = (type: string, metadata: Record<string, string> = { companyId: "co-a" }) => ({
  type,
  data: { object: { metadata } },
});

describe("Stripe webhook plan mapping", () => {
  it("a completed checkout activates the standard plan", () => {
    expect(planUpdateForEvent(event("checkout.session.completed"))).toEqual({
      companyId: "co-a",
      patch: { plan: "standard", status: "active" },
    });
  });

  it("a failed invoice puts the company past due with a 7-day grace", () => {
    const now = new Date("2026-12-09T00:00:00.000Z");
    const update = planUpdateForEvent(event("invoice.payment_failed"), now);
    expect(update?.patch.status).toBe("past_due");
    expect(update?.patch.graceEndsAt).toBe("2026-12-16T00:00:00.000Z");
  });

    it("a deleted subscription cancels the plan", () => {
    expect(planUpdateForEvent(event("customer.subscription.deleted"))?.patch).toEqual({
      plan: "none",
      status: "canceled",
    });
  });

  it("ignores events without our company metadata", () => {
    expect(planUpdateForEvent(event("checkout.session.completed", {}))).toBeNull();
    expect(planUpdateForEvent(event("payment_intent.created"))).toBeNull();
  });
});
