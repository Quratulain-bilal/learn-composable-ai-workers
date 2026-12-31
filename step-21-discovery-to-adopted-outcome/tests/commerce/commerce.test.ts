import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { CommerceContract } from "../../src/contracts/commerce";
import { CommerceService } from "../../src/commerce/service";

const files = import.meta.glob("../../commerce/sunrise-bakery.yaml", { query:"?raw", import:"default", eager:true }) as Record<string,string>;
const contract = CommerceContract.parse(parse(Object.values(files)[0]??""));

function mk(switchOn=false){
  return new CommerceService({ ...contract, paySwitch: switchOn ? "on" : "off" }, { "vendor-metro-flour": "Metro Flour" });
}
const payment = { paymentId:"p1", companyId:"org:sunrise-bakery", payeeId:"vendor-metro-flour", amountMinor:210000, currency:"PKR", recordRevision:"rev-1", purpose:"MF-2291", dueDate:"2027-03-08" };
const mandate = { mandateId:"m1", kind:"closed" as const, companyId:"org:sunrise-bakery", signedBy:"user-nadia", signedAt:"2027-03-03T10:00:00+05:00", recordRevision:"rev-1", paymentHash:`pay:org:sunrise-bakery:vendor-metro-flour:210000:PKR:rev-1:MF-2291`, payeeId:"vendor-metro-flour", amountMinor:210000, currency:"PKR" };

describe("commerce", () => {
  it("pay switch off blocks payment (fail closed)", () => {
    const svc = mk(false);
    const r = svc.authorizeAndPay({ payment, mandate, currentRevision:"rev-1", balanceAfterMinor:100000, now:"2027-03-08T09:00:00+05:00", idempotencyKey:"i1", providerPay:()=>({ok:true, providerRef:"tx1"}) });
    expect(r.status).toBe("refused"); expect(r.reason).toBe("pay_switch_off");
  });
  it("pays only when revision/current facts/floor/caps pass", () => {
    const svc = mk(true);
    const ok = svc.authorizeAndPay({ payment, mandate, currentRevision:"rev-1", balanceAfterMinor:100000, now:"2027-03-08T09:00:00+05:00", idempotencyKey:"i2", providerPay:()=>({ok:true, providerRef:"tx2"}) });
    expect(ok.status).toBe("paid");
  });
  it("stale revision or changed balance floor refuses", () => {
    const svc = mk(true);
    const stale = svc.authorizeAndPay({ payment, mandate, currentRevision:"rev-2", balanceAfterMinor:100000, now:"2027-03-08T09:00:00+05:00", idempotencyKey:"i3", providerPay:()=>({ok:true, providerRef:"tx3"}) });
    expect(stale.reason).toBe("record_revision_changed");
    const floor = svc.authorizeAndPay({ payment, mandate, currentRevision:"rev-1", balanceAfterMinor:6000, now:"2027-03-08T09:00:00+05:00", idempotencyKey:"i4", providerPay:()=>({ok:true, providerRef:"tx4"}) });
    expect(floor.reason).toBe("balance_floor");
  });
  it("timeout then retry does not pay twice (idempotency)", () => {
    const svc = mk(true);
    let calls=0;
    const t = svc.authorizeAndPay({ payment, mandate, currentRevision:"rev-1", balanceAfterMinor:100000, now:"2027-03-08T09:00:00+05:00", idempotencyKey:"i5", providerPay:()=>{ calls++; return {ok:false, timeout:true}; } });
    expect(t.status).toBe("unknown");
    // provider says it already succeeded on same key; our service marks paid only on ok, so check-before-retry would be external.
    // simulate duplicate event marking key then retry sees already_paid
    svc.applyProviderEvent({ providerEventId:"evt1", signatureValid:true, type:"payment.succeeded", idempotencyKey:"i5" });
    const r2 = svc.authorizeAndPay({ payment, mandate, currentRevision:"rev-1", balanceAfterMinor:100000, now:"2027-03-08T09:00:00+05:00", idempotencyKey:"i5", providerPay:()=>{ calls++; return {ok:true, providerRef:"tx5"}; } });
    expect(r2.status).toBe("already_paid");
    expect(calls).toBe(1);
  });
  it("provider events: bad signature rejected, duplicate deduped", () => {
    const svc = mk(true);
    expect(svc.applyProviderEvent({ providerEventId:"evt2", signatureValid:false, type:"payment.succeeded" }).reason).toBe("bad_signature");
    expect(svc.applyProviderEvent({ providerEventId:"evt3", signatureValid:true, type:"payment.succeeded" }).status).toBe("accepted");
    expect(svc.applyProviderEvent({ providerEventId:"evt3", signatureValid:true, type:"payment.succeeded" }).status).toBe("duplicate");
  });
  it("checkout scoped to buyer and contract amounts", () => {
    const svc = mk(true);
    const known = { "inv-1": { companyId:"org:crescent-sweets", amountMinor:50000, currency:"PKR", status:"open" } };
    expect(svc.checkoutForBuyer({ buyerCompanyId:"org:crescent-sweets", invoiceId:"inv-1", amountMinor:50000, currency:"PKR", knownInvoices:known, idempotencyKey:"c1" }).status).toBe("paid");
    expect(svc.checkoutForBuyer({ buyerCompanyId:"org:other", invoiceId:"inv-1", amountMinor:50000, currency:"PKR", knownInvoices:known, idempotencyKey:"c2" }).reason).toBe("wrong_company");
    expect(svc.checkoutForBuyer({ buyerCompanyId:"org:crescent-sweets", invoiceId:"inv-1", amountMinor:1, currency:"PKR", knownInvoices:known, idempotencyKey:"c3" }).reason).toBe("amount_mismatch");
  });
});
