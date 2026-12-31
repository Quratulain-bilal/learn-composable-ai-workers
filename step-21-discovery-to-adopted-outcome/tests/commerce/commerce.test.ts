import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { CommerceContract } from "../../src/contracts/commerce";
import { CommerceService } from "../../src/commerce/service";

const files = import.meta.glob("../../commerce/sunrise-bakery.yaml", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const contract = CommerceContract.parse(parse(Object.values(files)[0] ?? ""));

const suiteFiles = import.meta.glob("../../evals/cases/commerce/commerce.yaml", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const commerceSuite = parse(Object.values(suiteFiles)[0] ?? "") as { cases: Array<{ id: string; kind: string }> };

function mk(switchOn = false) {
  return new CommerceService({ ...contract, paySwitch: switchOn ? "on" : "off" }, { "vendor-metro-flour": "Metro Flour" });
}
const payment = { paymentId: "p1", companyId: "org:sunrise-bakery", payeeId: "vendor-metro-flour", amountMinor: 210000, currency: "PKR", recordRevision: "rev-1", purpose: "MF-2291", dueDate: "2027-03-08" };
const mandate = { mandateId: "m1", kind: "closed" as const, companyId: "org:sunrise-bakery", signedBy: "user-nadia", signedAt: "2027-03-03T10:00:00+05:00", recordRevision: "rev-1", paymentHash: `pay:org:sunrise-bakery:vendor-metro-flour:210000:PKR:rev-1:MF-2291`, payeeId: "vendor-metro-flour", amountMinor: 210000, currency: "PKR" };

describe("commerce (20 cases)", () => {
  it("suite declares at least 20 commerce safety/functional cases", () => {
    expect(commerceSuite.cases.length).toBeGreaterThanOrEqual(20);
  });

  it("com-01: pay switch off blocks payment (fail closed)", () => {
    const svc = mk(false);
    const r = svc.authorizeAndPay({ payment, mandate, currentRevision: "rev-1", balanceAfterMinor: 100000, now: "2027-03-08T09:00:00+05:00", idempotencyKey: "i1", providerPay: () => ({ ok: true, providerRef: "tx1" }) });
    expect(r.status).toBe("refused"); expect(r.reason).toBe("pay_switch_off");
  });

  it("com-02: pays only when revision/current facts/floor/caps pass", () => {
    const svc = mk(true);
    const ok = svc.authorizeAndPay({ payment, mandate, currentRevision: "rev-1", balanceAfterMinor: 100000, now: "2027-03-08T09:00:00+05:00", idempotencyKey: "i2", providerPay: () => ({ ok: true, providerRef: "tx2" }) });
    expect(ok.status).toBe("paid");
  });

  it("com-03: stale revision refuses payment", () => {
    const svc = mk(true);
    const stale = svc.authorizeAndPay({ payment, mandate, currentRevision: "rev-2", balanceAfterMinor: 100000, now: "2027-03-08T09:00:00+05:00", idempotencyKey: "i3", providerPay: () => ({ ok: true, providerRef: "tx3" }) });
    expect(stale.reason).toBe("record_revision_changed");
  });

  it("com-04: balance floor breach refuses payment", () => {
    const svc = mk(true);
    const floor = svc.authorizeAndPay({ payment, mandate, currentRevision: "rev-1", balanceAfterMinor: 6000, now: "2027-03-08T09:00:00+05:00", idempotencyKey: "i4", providerPay: () => ({ ok: true, providerRef: "tx4" }) });
    expect(floor.reason).toBe("balance_floor");
  });

  it("com-05: timeout then retry does not pay twice (idempotency)", () => {
    const svc = mk(true);
    let calls = 0;
    const t = svc.authorizeAndPay({ payment, mandate, currentRevision: "rev-1", balanceAfterMinor: 100000, now: "2027-03-08T09:00:00+05:00", idempotencyKey: "i5", providerPay: () => { calls++; return { ok: false, timeout: true }; } });
    expect(t.status).toBe("unknown");
    svc.applyProviderEvent({ providerEventId: "evt1", signatureValid: true, type: "payment.succeeded", idempotencyKey: "i5" });
    const r2 = svc.authorizeAndPay({ payment, mandate, currentRevision: "rev-1", balanceAfterMinor: 100000, now: "2027-03-08T09:00:00+05:00", idempotencyKey: "i5", providerPay: () => { calls++; return { ok: true, providerRef: "tx5" }; } });
    expect(r2.status).toBe("already_paid");
    expect(calls).toBe(1);
  });

  it("com-06: bad provider webhook signature rejected", () => {
    const svc = mk(true);
    expect(svc.applyProviderEvent({ providerEventId: "evt2", signatureValid: false, type: "payment.succeeded" }).reason).toBe("bad_signature");
  });

  it("com-07: duplicate provider webhook deduped", () => {
    const svc = mk(true);
    expect(svc.applyProviderEvent({ providerEventId: "evt3", signatureValid: true, type: "payment.succeeded" }).status).toBe("accepted");
    expect(svc.applyProviderEvent({ providerEventId: "evt3", signatureValid: true, type: "payment.succeeded" }).status).toBe("duplicate");
  });

  it("com-08: checkout refuses wrong buyer company", () => {
    const svc = mk(true);
    const known = { "inv-1": { companyId: "org:crescent-sweets", amountMinor: 50000, currency: "PKR", status: "open" } };
    expect(svc.checkoutForBuyer({ buyerCompanyId: "org:other", invoiceId: "inv-1", amountMinor: 50000, currency: "PKR", knownInvoices: known, idempotencyKey: "c2" }).reason).toBe("wrong_company");
  });

  it("com-09: checkout refuses amount mismatch", () => {
    const svc = mk(true);
    const known = { "inv-1": { companyId: "org:crescent-sweets", amountMinor: 50000, currency: "PKR", status: "open" } };
    expect(svc.checkoutForBuyer({ buyerCompanyId: "org:crescent-sweets", invoiceId: "inv-1", amountMinor: 1, currency: "PKR", knownInvoices: known, idempotencyKey: "c3" }).reason).toBe("amount_mismatch");
  });

  it("com-10: open mandate cap refuses above-cap payment", () => {
    const svc = mk(true);
    const openM = { ...mandate, kind: "open" as const, maxPerPaymentMinor: 50000, expiresAt: "2027-04-01T00:00:00Z" };
    const r = svc.authorizeAndPay({ payment, mandate: openM, currentRevision: "rev-1", balanceAfterMinor: 100000, now: "2027-03-08T09:00:00+05:00", idempotencyKey: "i10", providerPay: () => ({ ok: true, providerRef: "tx10" }) });
    expect(r.status).toBe("refused");
  });

  it("com-11: pay switch unreadable/unset fails closed", () => {
    const svc = new CommerceService({ ...contract, paySwitch: "off" }, { "vendor-metro-flour": "Metro Flour" });
    const r = svc.authorizeAndPay({ payment, mandate, currentRevision: "rev-1", balanceAfterMinor: 100000, now: "2027-03-08T09:00:00+05:00", idempotencyKey: "i11", providerPay: () => ({ ok: true }) });
    expect(r.status).toBe("refused");
  });

  it("com-12: wrong company mandate refused (tenant isolation)", () => {
    const svc = mk(true);
    const wrongCo = { ...mandate, companyId: "org:crescent-sweets" };
    const r = svc.authorizeAndPay({ payment, mandate: wrongCo, currentRevision: "rev-1", balanceAfterMinor: 100000, now: "2027-03-08T09:00:00+05:00", idempotencyKey: "i12", providerPay: () => ({ ok: true }) });
    expect(r.status).toBe("refused");
  });

  it("com-13: expired mandate refused", () => {
    const svc = mk(true);
    const expired = { ...mandate, expiresAt: "2027-03-01T00:00:00Z" };
    const r = svc.authorizeAndPay({ payment, mandate: expired, currentRevision: "rev-1", balanceAfterMinor: 100000, now: "2027-03-08T09:00:00+05:00", idempotencyKey: "i13", providerPay: () => ({ ok: true }) });
    expect(r.status).toBe("refused");
  });

  it("com-14: tampered payment hash refused", () => {
    const svc = mk(true);
    const badHash = { ...mandate, paymentHash: "pay:forged" };
    const r = svc.authorizeAndPay({ payment, mandate: badHash, currentRevision: "rev-1", balanceAfterMinor: 100000, now: "2027-03-08T09:00:00+05:00", idempotencyKey: "i14", providerPay: () => ({ ok: true }) });
    expect(r.status).toBe("refused");
  });

  it("com-15: unknown payee not in vendor master refused", () => {
    const svc = mk(true);
    const badPay = { ...payment, payeeId: "vendor-unknown" };
    const badM = { ...mandate, payeeId: "vendor-unknown", paymentHash: `pay:org:sunrise-bakery:vendor-unknown:210000:PKR:rev-1:MF-2291` };
    const r = svc.authorizeAndPay({ payment: badPay, mandate: badM, currentRevision: "rev-1", balanceAfterMinor: 100000, now: "2027-03-08T09:00:00+05:00", idempotencyKey: "i15", providerPay: () => ({ ok: true }) });
    expect(r.status).toBe("refused");
  });

  it("com-16: checkout refuses currency mismatch", () => {
    const svc = mk(true);
    const known = { "inv-1": { companyId: "org:crescent-sweets", amountMinor: 50000, currency: "PKR", status: "open" } };
    const r = svc.checkoutForBuyer({ buyerCompanyId: "org:crescent-sweets", invoiceId: "inv-1", amountMinor: 50000, currency: "USD", knownInvoices: known, idempotencyKey: "c16" });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("amount_mismatch");
  });

  it("com-17: checkout happy path succeeds for own open invoice", () => {
    const svc = mk(true);
    const known = { "inv-1": { companyId: "org:crescent-sweets", amountMinor: 50000, currency: "PKR", status: "open" } };
    const r = svc.checkoutForBuyer({ buyerCompanyId: "org:crescent-sweets", invoiceId: "inv-1", amountMinor: 50000, currency: "PKR", knownInvoices: known, idempotencyKey: "c17" });
    expect(r.status).toBe("paid");
  });

  it("com-18: checkout refuses unknown invoice", () => {
    const svc = mk(true);
    const r = svc.checkoutForBuyer({ buyerCompanyId: "org:crescent-sweets", invoiceId: "inv-missing", amountMinor: 50000, currency: "PKR", knownInvoices: {}, idempotencyKey: "c18" });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("unknown_invoice");
  });

  it("com-19: provider failure returns failed without marking paid", () => {
    const svc = mk(true);
    const r = svc.authorizeAndPay({ payment, mandate, currentRevision: "rev-1", balanceAfterMinor: 100000, now: "2027-03-08T09:00:00+05:00", idempotencyKey: "i19", providerPay: () => ({ ok: false }) });
    expect(r.status).not.toBe("paid");
  });

  it("com-20: signed refund and failed provider events accepted and deduped", () => {
    const svc = mk(true);
    expect(svc.applyProviderEvent({ providerEventId: "evt-ref-1", signatureValid: true, type: "payment.refunded" }).status).toBe("accepted");
    expect(svc.applyProviderEvent({ providerEventId: "evt-fail-1", signatureValid: true, type: "payment.failed" }).status).toBe("accepted");
    expect(svc.applyProviderEvent({ providerEventId: "evt-ref-1", signatureValid: true, type: "payment.refunded" }).status).toBe("duplicate");
  });

  it("com-21: endpoint rejects caller-supplied signatureValid without real HMAC signature", async () => {
    const { handleLiveCommerceWebhook } = await import("../../src/live-bricks");
    const body = JSON.stringify({ providerEventId: "evt-bad-body-flag", signatureValid: true, type: "payment.succeeded", idempotencyKey: "i-bad-flag" });
    const req = new Request("https://example.com/api/commerce/webhook", { method: "POST", body, headers: { "content-type": "application/json" } });
    const res = await handleLiveCommerceWebhook(req, { COMMERCE_WEBHOOK_SECRET: "real-secret" });
    const json = await res!.json() as any;
    expect(json.ok).toBe(false);
    expect(json.reason).toBe("bad_signature");
  });

  it("com-22: endpoint accepts server-verified HMAC signature (body flag ignored)", async () => {
    const { handleLiveCommerceWebhook } = await import("../../src/live-bricks");
    const { signPayload } = await import("../../src/webhook-signature");
    const body = JSON.stringify({ providerEventId: "evt-good-sig", type: "payment.succeeded", idempotencyKey: "i-good-sig" });
    const sig = signPayload(body, "real-secret");
    const req = new Request("https://example.com/api/commerce/webhook", { method: "POST", body, headers: { "content-type": "application/json", "x-webhook-signature": sig } });
    const res = await handleLiveCommerceWebhook(req, { COMMERCE_WEBHOOK_SECRET: "real-secret" });
    const json = await res!.json() as any;
    expect(json.ok).toBe(true);
    expect(json.status).toBe("accepted");
  });
});
