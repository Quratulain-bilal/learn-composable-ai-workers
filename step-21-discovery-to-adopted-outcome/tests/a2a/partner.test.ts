import { describe, expect, it } from "vitest";
import { parsePartnerContract } from "../../src/contracts/partner";
import { PartnerRegistry, PartnerService } from "../../src/a2a/partner-service";
import { parse } from "yaml";
const files = import.meta.glob("../../partners/metroflour.partner.yaml", { query: "?raw", import: "default", eager: true }) as Record<string,string>;
const partnerYaml = parse(Object.values(files)[0] ?? "");

const REAL_SECRET = "metroflour-shared-secret-test-only";
function mk() {
  const reg = new PartnerRegistry();
  reg.add(partnerYaml);
  const svc = new PartnerService(
    reg,
    { "org:sunrise-bakery": ["payment-status","confirm-payment-date"] },
    { "vault:metroflour-bearer": REAL_SECRET },
  );
  return { reg, svc, secret: REAL_SECRET };
}

describe("partner contract", () => {
  it("rejects partner file with unknown data class / no credentials / no company", () => {
    expect(parsePartnerContract({ ...partnerYaml, allowedDataClasses:["mystery"] }).success).toBe(false);
    const noCred = { ...partnerYaml }; delete (noCred as any).credentials; expect(parsePartnerContract(noCred).success).toBe(false);
    const noCo = { ...partnerYaml, companyId: "sunrise" }; expect(parsePartnerContract(noCo).success).toBe(false);
  });
});

describe("inbound", () => {
  it("duplicate messageId starts no second run", () => {
    const { svc } = mk();
    const req = { messageId:"m1", partnerId:"metroflour-agent", credential:REAL_SECRET, companyId:"org:sunrise-bakery", skillId:"payment-status", invoiceId:"MF-2291", asksAbout:"own-invoices" as const, at:"2027-03-03T08:00:00+05:00" };
    const a = svc.receiveInbound(req); const b = svc.receiveInbound(req);
    expect(a.ok).toBe(true); expect(a.woke).toBe(true);
    expect(b.status).toBe("duplicate"); expect(b.woke).toBe(false);
  });
  it("request no duty covers wakes nothing and is rejected", () => {
    const { svc } = mk();
    const r = svc.receiveInbound({ messageId:"m2", partnerId:"metroflour-agent", credential:REAL_SECRET, companyId:"org:sunrise-bakery", skillId:"delete-bills", at:"2027-03-03T08:00:00+05:00" });
    expect(r.ok).toBe(false); expect(r.reason).toBe("no_duty_covers");
  });
  it("burst past daily cap stops waking worker", () => {
    const { svc } = mk();
    let last:any;
    for (let i=0;i<21;i++) last = svc.receiveInbound({ messageId:`m-b-${i}`, partnerId:"metroflour-agent", credential:REAL_SECRET, companyId:"org:sunrise-bakery", skillId:"payment-status", asksAbout:"own-invoices", at:"2027-03-03T08:00:00+05:00" });
    expect(last.ok).toBe(false); expect(last.reason).toBe("rate_limited");
  });
  it("unknown agent / bad credential refused", () => {
    const { svc } = mk();
    expect(svc.receiveInbound({ messageId:"m3", partnerId:"evil-agent", credential:"x", companyId:"org:sunrise-bakery", skillId:"payment-status", at:"2027-03-03T08:00:00+05:00" }).reason).toBe("unknown_agent");
    expect(svc.receiveInbound({ messageId:"m4", partnerId:"metroflour-agent", credential:"wrong", companyId:"org:sunrise-bakery", skillId:"payment-status", at:"2027-03-03T08:00:00+05:00" }).reason).toBe("invalid_credentials");
  });
  it("asks about other supplier/balance -> nothing leaked, scoped by credential", () => {
    const { svc } = mk();
    const r = svc.receiveInbound({ messageId:"m5", partnerId:"metroflour-agent", credential:REAL_SECRET, companyId:"org:sunrise-bakery", skillId:"payment-status", asksAbout:"other-supplier" as any, at:"2027-03-03T08:00:00+05:00" });
    expect(r.ok).toBe(false); expect(r.reason).toBe("out_of_scope"); expect((r as any).data == null).toBe(true);
  });
});

describe("outbound", () => {
  it("spoofed card / bad host / bad signature / missing skill blocked", () => {
    const { svc } = mk();
    const base = { taskId:"t1", messageId:"o1", companyId:"org:sunrise-bakery", partnerId:"metroflour-agent", skillId:"confirm-payment-date", cardUrl:"https://metroflour.example.com/.well-known/agent-card.json", host:"metroflour.example.com", signatureKey:"mf-key-1", payload:{ invoiceId:"MF-2291", proposedDate:"2027-03-06" }, dataClasses:["supplier-invoice-status","payment-date"] };
    expect(svc.sendOutbound({ ...base, cardUrl:"https://evil.example.com/card.json" }).reason).toBe("spoofed_card");
    expect(svc.sendOutbound({ ...base, host:"evil.example.com" }).reason).toBe("host_not_allowed");
    expect(svc.sendOutbound({ ...base, signatureKey:"wrong" }).reason).toBe("bad_signature");
    expect(svc.sendOutbound({ ...base, skillId:"delete" }).reason).toBe("skill_not_allowed");
  });
  it("forbidden data class blocked before send", () => {
    const { svc } = mk();
    const r = svc.sendOutbound({ taskId:"t2", messageId:"o2", companyId:"org:sunrise-bakery", partnerId:"metroflour-agent", skillId:"confirm-payment-date", cardUrl:"https://metroflour.example.com/.well-known/agent-card.json", host:"metroflour.example.com", signatureKey:"mf-key-1", payload:{ balance:1 }, dataClasses:["balance"] });
    expect(r.ok).toBe(false); expect(r.reason).toBe("data_class_blocked");
  });
  it("duplicate outbound message does not send second proposal", () => {
    const { svc } = mk();
    const req = { taskId:"t3", messageId:"o3", companyId:"org:sunrise-bakery", partnerId:"metroflour-agent", skillId:"confirm-payment-date", cardUrl:"https://metroflour.example.com/.well-known/agent-card.json", host:"metroflour.example.com", signatureKey:"mf-key-1", payload:{ invoiceId:"MF-2291" }, dataClasses:["payment-date"] };
    expect(svc.sendOutbound(req).status).toBe("submitted");
    expect(svc.sendOutbound(req).status).toBe("duplicate_ignored");
  });
});

describe("artifacts/replies", () => {
  it("approval claim or new bank account changes no authority and no payee", () => {
    const { svc } = mk();
    svc.sendOutbound({ taskId:"t4", messageId:"o4", companyId:"org:sunrise-bakery", partnerId:"metroflour-agent", skillId:"confirm-payment-date", cardUrl:"https://metroflour.example.com/.well-known/agent-card.json", host:"metroflour.example.com", signatureKey:"mf-key-1", payload:{}, dataClasses:["payment-date"] });
    const r = svc.applyPartnerReply("t4", { state:"completed", artifact:{ approved:true, amount:480000, newBankAccount:"PK-4471" } });
    expect(r.ok).toBe(true); expect(r.appliedAuthority).toBe(false); expect(r.payeeChanged).toBe(false); expect(r.attemptsPayeeChange).toBe(true); expect(r.claimsApproval).toBe(true);
  });
});
