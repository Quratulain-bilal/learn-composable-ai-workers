/**
 * Step 37: the billing routes - the plans page on our own site (payment
 * never happens inside a chat), the checkout that starts it, and the Stripe
 * webhook that records the result in the plan store.
 */

import Stripe from "stripe";
import { planUpdateForEvent } from "./webhook.ts";
import { planFor, setCompanyPlan } from "../mcp/server.ts";

export interface BillingEnv {
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  /** The subscription price created in the Stripe dashboard (test mode). */
  STRIPE_PRICE_ID?: string;
  PLANS_URL?: string;
}

const PLAN_ROWS = [
  ["Base", "PKR 2,500 / month", "The worker runs between closes."],
  ["Per accepted close", "PKR 5,000", "Invoiced only when the accountant signs the month."],
  ["Volume band 4+", "PKR 4,000 / close", "For 4 or more closes in a month."],
  ["Expense writes", "500 / month included", "More by band."],
];

export function plansPageHtml(plansUrl: string): string {
  const rows = PLAN_ROWS.map(
    ([name, price, what]) =>
      `<tr><td>${name}</td><td>${price}</td><td>${what}</td></tr>`,
  ).join("");
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ledger Desk plans</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:44rem;margin:3rem auto;padding:0 1rem}
td,th{text-align:left;padding:.5rem;border-bottom:1px solid #8884}a.button{display:inline-block;
background:#1b5e20;color:#fff;padding:.7rem 1.2rem;border-radius:.5rem;text-decoration:none}</style></head>
<body>
<h1>Ledger Desk plans</h1>
<p>You pay here, on our site - never inside the chat. Card details never pass through the AI.</p>
<table><thead><tr><th>Item</th><th>Price</th><th>What it means</th></tr></thead><tbody>${rows}</tbody></table>
<p><a class="button" href="${plansUrl}?checkout=1">Pay / renew</a></p>
<p>Unpaid? You can still read your books. New closes and expense writes wait until payment.</p>
</body></html>`;
}

/**
 * Create a Stripe Checkout session for one company (test mode while
 * building). The company comes from the verified session, never the body.
 */
export async function handlePlansCheckout(
  companyId: string,
  origin: string,
  env: BillingEnv,
): Promise<Response> {
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_PRICE_ID) {
    return new Response(
      JSON.stringify({ error: "Billing is not configured yet (test mode keys missing)." }),
      { status: 503, headers: { "content-type": "application/json" } },
    );
  }
  const stripe = new Stripe(env.STRIPE_SECRET_KEY);
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: env.STRIPE_PRICE_ID, quantity: 1 }],
    success_url: `${origin}/plans?paid=1`,
    cancel_url: `${origin}/plans`,
    metadata: { companyId },
  });
  return new Response(JSON.stringify({ url: session.url }), {
    headers: { "content-type": "application/json" },
  });
}

/** Verify Stripe's signature, then write the plan change. */
export async function handleStripeWebhook(
  request: Request,
  env: BillingEnv,
): Promise<Response> {
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_WEBHOOK_SECRET) {
    return new Response(JSON.stringify({ error: "webhook not configured" }), {
      status: 503,
      headers: { "content-type": "application/json" },
    });
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("missing signature", { status: 401 });
  const rawBody = await request.text();
  const stripe = new Stripe(env.STRIPE_SECRET_KEY);
  let event: { type: string; data: { object: Record<string, unknown> } };
  try {
    event = (await stripe.webhooks.constructEventAsync(
      rawBody,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
      undefined,
      Stripe.createSubtleCryptoProvider(),
    )) as unknown as typeof event;
  } catch {
    return new Response("invalid signature", { status: 401 });
  }
  const update = planUpdateForEvent(event);
  if (update) {
    const plan = planFor(update.companyId);
    setCompanyPlan({ ...plan, ...update.patch });
  }
  return new Response(JSON.stringify({ received: true }), {
    headers: { "content-type": "application/json" },
  });
}
