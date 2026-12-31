import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { Roster } from "../../src/contracts/roster";
import { AutonomyLedger, minRung } from "../../src/contracts/autonomy";
import { AutonomyService, QuestionCaps } from "../../src/autonomy/service";

const rosterFiles = import.meta.glob("../../team/ROSTER.yaml", { query:"?raw", import:"default", eager:true }) as Record<string,string>;
const ledgerFiles = import.meta.glob("../../autonomy/sunrise-bakery.ledger.yaml", { query:"?raw", import:"default", eager:true }) as Record<string,string>;
const roster = Roster.parse(parse(Object.values(rosterFiles)[0]??""));
const ledger = AutonomyLedger.parse(parse(Object.values(ledgerFiles)[0]??""));

function mk() { return new AutonomyService(Roster.parse(roster), AutonomyLedger.parse(ledger)); }

describe("autonomy ledger/authorize", () => {
  it("uses min(ledger, manifest ceiling); missing => observe", () => {
    const svc = mk();
    expect(svc.effectiveRung("org:sunrise-bakery","bills-worker","watch-bills","bank.categorise","execute")).toBe("execute");
    expect(svc.effectiveRung("org:sunrise-bakery","bills-worker","watch-bills","bank.categorise","draft")).toBe("draft");
    expect(svc.effectiveRung("org:sunrise-bakery","bills-worker","x","unknown","execute")).toBe("observe");
  });
  it("authorize blocks unearned rung and missing ledger fails closed", () => {
    const svc = mk();
    const d = svc.authorize("org:sunrise-bakery","bills-worker","chase-missing","supplier.reminder","execute","execute");
    expect(d.allow).toBe(false); expect(d.needsApproval).toBeFalsy(); // draft cannot execute
    const missing = svc.authorize("org:sunrise-bakery","bills-worker","none","nope","execute","execute");
    expect(missing.allow).toBe(false); expect(missing.rung).toBe("observe");
  });
  it("above-ceiling ledger entry is constrained by ceiling", () => {
    const svc = mk();
    // supplier.reminder ceiling is execute_with_approval in ledger; even if manifest says execute, min applies
    expect(svc.effectiveRung("org:sunrise-bakery","bills-worker","chase-missing","supplier.reminder","execute")).toBe("draft");
    expect(minRung("execute","execute_with_approval")).toBe("execute_with_approval");
  });
});

describe("promotion", () => {
  it("refuses self-grant, non-roster granter, missing evidence, >1 rung, above ceiling", () => {
    const svc = mk();
    const base = { companyId:"org:sunrise-bakery", workerId:"bills-worker", dutyId:"chase-missing", actionType:"supplier.reminder", from:"draft" as const, to:"execute_with_approval" as const, ceiling:"execute_with_approval" as const, grantedByPerson:"user-nadia", evidence:["ok"], updatedAt:"2027-03-02T00:00:00Z" };
    expect(svc.promote({ ...base, self:true }).reason).toBe("self_grant_forbidden");
    expect(svc.promote({ ...base, grantedByPerson:"bills-worker" }).reason).toBe("self_grant_forbidden");
    expect(svc.promote({ ...base, grantedByPerson:"user-unknown" }).reason).toBe("granter_not_in_roster");
    expect(svc.promote({ ...base, evidence:[] }).reason).toBe("missing_evidence");
    expect(svc.promote({ ...base, to:"execute" }).reason).toBe("must_promote_one_rung");
    expect(svc.promote({ ...base, to:"execute_with_approval", ceiling:"draft" }).reason).toBe("above_ceiling");
  });
  it("allows valid one-rung promotion by roster person", () => {
    const svc = mk();
    const r = svc.promote({ companyId:"org:sunrise-bakery", workerId:"bills-worker", dutyId:"chase-missing", actionType:"supplier.reminder", from:"draft", to:"execute_with_approval", ceiling:"execute_with_approval", grantedByPerson:"user-nadia", evidence:["4 weeks no correction"], updatedAt:"2027-03-02T00:00:00Z" });
    expect(r.ok).toBe(true);
    expect(svc.getEntry("org:sunrise-bakery","bills-worker","chase-missing","supplier.reminder")?.rung).toBe("execute_with_approval");
  });
});

describe("demotion and caps", () => {
  it("demotes at once and records reason; runtime/model change drops rung", () => {
    const svc = mk();
    const r = svc.demote("org:sunrise-bakery","bills-worker","watch-bills","bank.categorise","correction","2027-03-03T10:00:00Z",1);
    expect(r.ok).toBe(true); expect((r as any).rung).toBe("execute_with_approval");
    const r2 = svc.demote("org:sunrise-bakery","bills-worker","watch-bills","bank.categorise","runtime_change","2027-03-04T10:00:00Z",1);
    expect((r2 as any).rung).toBe("draft");
  });
  it("caps queue overflow to digest", () => {
    const caps = new QuestionCaps(roster);
    let last:any; for(let i=0;i<26;i++) last = caps.ask("user-nadia","2027-03-03");
    expect(last.ok).toBe(false); expect(last.queuedForDigest).toBe(true);
  });
  it("cross-company rung not used", () => {
    const svc = mk();
    expect(svc.effectiveRung("org:other-co","bills-worker","watch-bills","bank.categorise","execute")).toBe("observe");
  });
});
