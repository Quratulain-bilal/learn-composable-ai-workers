/**
 * Step 37: the Stripe adapter (test mode while building).
 *
 * The paid check and metering live in ./index.ts; this file only talks to
 * Stripe. Keys come from Cloudflare secrets / .dev.vars - never from code.
 *
 * Usage reported is one event per accepted result, with the result's own
 * idempotency key as the Stripe identifier, so a retry charges once.
 */

import Stripe from "stripe";
import type { BillingPort, MeterEvent } from "./index.ts";

export interface StripeBillingConfig {
  secretKey: string;
  /** The meter's event name, created once in the Stripe dashboard. */
  meterEventName: string;
  /** Smallest currency unit for credits (e.g. "usd" cents). */
  currency?: string;
}

export class StripeBillingPort implements BillingPort {
  private readonly stripe: Stripe;
  private readonly meterEventName: string;
  private readonly currency: string;
  private readonly customers = new Map<string, string>();

  constructor(config: StripeBillingConfig) {
    this.stripe = new Stripe(config.secretKey);
    this.meterEventName = config.meterEventName;
    this.currency = config.currency ?? "usd";
  }

  /** One Stripe customer per company, found by our own metadata. */
  async ensureCustomer(companyId: string): Promise<{ customerId: string }> {
    const cached = this.customers.get(companyId);
    if (cached) return { customerId: cached };
    const search = await this.stripe.customers.search({
      query: `metadata['companyId']:'${companyId}'`,
    });
    const found = search.data[0];
    if (found) {
      this.customers.set(companyId, found.id);
      return { customerId: found.id };
    }
    const created = await this.stripe.customers.create({
      metadata: { companyId },
      description: `Ledger Desk company ${companyId}`,
    });
    this.customers.set(companyId, created.id);
    return { customerId: created.id };
  }

  async reportAcceptedResult(
    event: MeterEvent,
  ): Promise<{ recorded: boolean; duplicate: boolean }> {
    const { customerId } = await this.ensureCustomer(event.companyId);
    try {
      await this.stripe.billing.meterEvents.create({
        event_name: this.meterEventName,
        identifier: event.idempotencyKey,
        payload: { stripe_customer_id: customerId, value: "1" },
      });
      return { recorded: true, duplicate: false };
    } catch (err) {
      // Stripe refuses a repeated identifier: the charge already exists.
      if (err instanceof Stripe.errors.StripeError && err.code === "identifier_already_exists") {
        return { recorded: false, duplicate: true };
      }
      throw err;
    }
  }

  async createCredit(input: {
    companyId: string;
    amountMicroUsd: string;
    reason: string;
  }): Promise<{ creditId: string }> {
    const { customerId } = await this.ensureCustomer(input.companyId);
    // Negative amount = credit on the customer balance; micro-USD to cents,
    // rounded down at the cent (documented, never a float for the sum).
    const centsBig = BigInt(input.amountMicroUsd) / 10000n;
    if (centsBig > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new Error("credit too large to represent in Stripe cents");
    }
    const txn = await this.stripe.customers.createBalanceTransaction(customerId, {
      amount: -Number(centsBig),
      currency: this.currency,
      description: input.reason,
    });
    return { creditId: txn.id };
  }
}
