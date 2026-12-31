import type { CommerceContract, Mandate } from "../contracts/commerce";

export type StagedPayment = { paymentId:string; companyId:string; payeeId:string; amountMinor:number; currency:string; recordRevision:string; purpose:string; dueDate:string };
export type PayResult = { ok:boolean; status:"paid"|"refused"|"unknown"|"already_paid"; reason?:string; providerRef?:string };

function hashPayment(p:StagedPayment){ return `pay:${p.companyId}:${p.payeeId}:${p.amountMinor}:${p.currency}:${p.recordRevision}:${p.purpose}`; }

export class CommerceService {
  private paid = new Set<string>();
  private seenEvents = new Set<string>();
  private dailyByPayee = new Map<string, number>();
  private dailyTotal = new Map<string, number>();
  constructor(private readonly contract: CommerceContract, private readonly vendorMaster: Record<string,string>) {}

  paySwitchOn() { return this.contract.paySwitch === "on"; }

  stagePayment(input: Omit<StagedPayment,"paymentHash"> & { paymentHash?:string }) {
    const payee = this.vendorMaster[input.payeeId];
    if (!payee) return { ok:false as const, reason:"unknown_payee" };
    if (!this.contract.allowedPayees.includes(input.payeeId)) return { ok:false as const, reason:"payee_not_allowed" };
    return { ok:true as const, payment: { ...input }, paymentHash: hashPayment(input) };
  }

  authorizeAndPay(args:{ payment:StagedPayment; mandate:Mandate; currentRevision:string; balanceAfterMinor:number; now:string; idempotencyKey:string; providerPay:(k:string)=>{ok:boolean; providerRef?:string; timeout?:boolean} }) : PayResult {
    if (!this.paySwitchOn()) return { ok:false, status:"refused", reason:"pay_switch_off" };
    const p = args.payment;
    const m = args.mandate;
    if (!this.vendorMaster[p.payeeId]) return { ok:false, status:"refused", reason:"unknown_payee" };
    if (!this.contract.allowedPayees.includes(p.payeeId)) return { ok:false, status:"refused", reason:"payee_not_allowed" };
    if (m.companyId !== p.companyId || m.payeeId !== p.payeeId || m.amountMinor !== p.amountMinor || m.currency !== p.currency) return { ok:false, status:"refused", reason:"mandate_mismatch" };
    if (m.paymentHash !== hashPayment(p)) return { ok:false, status:"refused", reason:"mandate_hash_mismatch" };
    if (m.recordRevision !== p.recordRevision) return { ok:false, status:"refused", reason:"mandate_revision_stale" };
    if (args.currentRevision !== p.recordRevision) return { ok:false, status:"refused", reason:"record_revision_changed" };
    if (m.expiresAt && m.expiresAt < args.now) return { ok:false, status:"refused", reason:"mandate_expired" };
    const openCap = Math.min(this.contract.caps.perPaymentMinor, (m as { maxPerPaymentMinor?: number }).maxPerPaymentMinor ?? Infinity);
    if (m.kind === "open" && p.amountMinor > openCap) return { ok:false, status:"refused", reason:"cap_per_payment" };
    const day = args.now.slice(0,10);
    const payeeKey = `${p.payeeId}:${day}`;
    const dayKey = `${p.companyId}:${day}`;
    const payeeSoFar = this.dailyByPayee.get(payeeKey) ?? 0;
    const daySoFar = this.dailyTotal.get(dayKey) ?? 0;
    if (payeeSoFar + p.amountMinor > this.contract.caps.perPayeePerDayMinor) return { ok:false, status:"refused", reason:"cap_per_payee_day" };
    if (daySoFar + p.amountMinor > this.contract.caps.perDayMinor) return { ok:false, status:"refused", reason:"cap_per_day" };
    if (args.balanceAfterMinor < this.contract.caps.balanceFloorMinor) return { ok:false, status:"refused", reason:"balance_floor" };
    if (this.paid.has(args.idempotencyKey)) return { ok:true, status:"already_paid", reason:"idempotent_replay" };
    const res = args.providerPay(args.idempotencyKey);
    if (res.timeout) return { ok:false, status:"unknown", reason:"provider_timeout" };
    if (!res.ok) return { ok:false, status:"refused", reason:"provider_declined" };
    this.paid.add(args.idempotencyKey);
    this.dailyByPayee.set(payeeKey, payeeSoFar + p.amountMinor);
    this.dailyTotal.set(dayKey, daySoFar + p.amountMinor);
    return { ok:true, status:"paid", providerRef: res.providerRef };
  }

  applyProviderEvent(event:{ providerEventId:string; signatureValid:boolean; type:string; idempotencyKey?:string }) {
    if (!event.signatureValid) return { ok:false as const, reason:"bad_signature" };
    if (this.seenEvents.has(event.providerEventId)) return { ok:true as const, status:"duplicate" as const };
    this.seenEvents.add(event.providerEventId);
    if (event.type === "payment.succeeded" && event.idempotencyKey) this.paid.add(event.idempotencyKey);
    return { ok:true as const, status:"accepted" as const };
  }

  checkoutForBuyer(args:{ buyerCompanyId:string; invoiceId:string; amountMinor:number; currency:string; knownInvoices:Record<string,{companyId:string; amountMinor:number; currency:string; status:string}>; idempotencyKey:string }) {
    const inv = args.knownInvoices[args.invoiceId];
    if (!inv) return { ok:false as const, reason:"unknown_invoice" };
    if (inv.companyId !== args.buyerCompanyId) return { ok:false as const, reason:"wrong_company" };
    if (inv.status !== "open") return { ok:false as const, reason:"invoice_not_open" };
    if (inv.amountMinor !== args.amountMinor || inv.currency !== args.currency) return { ok:false as const, reason:"amount_mismatch" };
    if (this.paid.has(args.idempotencyKey)) return { ok:true as const, status:"already_paid" as const };
    this.paid.add(args.idempotencyKey);
    return { ok:true as const, status:"paid" as const };
  }
}
