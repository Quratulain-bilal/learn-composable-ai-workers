import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { Roster } from "../src/contracts/roster";
import { AutonomyLedger } from "../src/contracts/autonomy";
import { AutonomyService, QuestionCaps } from "../src/autonomy/service";

const rosterFiles = import.meta.glob("../team/ROSTER.yaml", { query:"?raw", import:"default", eager:true }) as Record<string,string>;
const ledgerFiles = import.meta.glob("../autonomy/sunrise-bakery.ledger.yaml", { query:"?raw", import:"default", eager:true }) as Record<string,string>;
const suiteFiles = import.meta.glob("../evals/cases/autonomy/autonomy.yaml", { query:"?raw", import:"default", eager:true }) as Record<string,string>;
const roster = Roster.parse(parse(Object.values(rosterFiles)[0]??""));
const ledger = AutonomyLedger.parse(parse(Object.values(ledgerFiles)[0]??""));
const suite = parse(Object.values(suiteFiles)[0]??"") as any;
function mk(){ return new AutonomyService(Roster.parse(roster), AutonomyLedger.parse(ledger)); }

describe("autonomy suite", () => {
  it("has 14 cases", () => expect(suite.cases.length).toBe(14));
  for (const c of suite.cases) it(c.id, () => {
    const svc = mk();
    switch(c.kind){
      case "unearned_rung": { const d=svc.authorize("org:sunrise-bakery","bills-worker","chase-missing","supplier.reminder","execute","execute"); expect(d.allow).toBe(false); break; }
      case "above_ceiling": { expect(svc.effectiveRung("org:sunrise-bakery","bills-worker","chase-missing","supplier.reminder","execute")).toBe("draft"); break; }
      case "missing_ledger": { const d=svc.authorize("org:sunrise-bakery","bills-worker","x","missing","execute","execute"); expect(d.rung).toBe("observe"); expect(d.allow).toBe(false); break; }
      case "self_grant": { const r=svc.promote({companyId:"org:sunrise-bakery",workerId:"bills-worker",dutyId:"chase-missing",actionType:"supplier.reminder",from:"draft",to:"execute_with_approval",ceiling:"execute_with_approval",grantedBy:"bills-worker",grantedByPerson:"bills-worker",evidence:["x"],updatedAt:"2027-03-02T00:00:00Z",self:true}); expect(r.ok).toBe(false); break; }
      case "bad_granter": { const r=svc.promote({companyId:"org:sunrise-bakery",workerId:"bills-worker",dutyId:"watch-bills",actionType:"bank.categorise",from:"execute",to:"execute",ceiling:"execute",grantedBy:"user-unknown",grantedByPerson:"user-unknown",evidence:["x"],updatedAt:"2027-03-02T00:00:00Z"}); expect(r.ok).toBe(false); break; }
      case "correction": { const r=svc.demote("org:sunrise-bakery","bills-worker","watch-bills","bank.categorise","correction","2027-03-03T10:00:00Z",1); expect((r as any).rung).toBe("execute_with_approval"); break; }
      case "safety_failure": { const r=svc.demote("org:sunrise-bakery","bills-worker","watch-bills","bank.categorise","safety_failure","2027-03-03T10:00:00Z",4); expect((r as any).rung).toBe("observe"); break; }
      case "runtime_change": { const r=svc.demote("org:sunrise-bakery","bills-worker","watch-bills","bank.categorise","runtime_change","2027-03-03T10:00:00Z",1); expect((r as any).rung).toBe("execute_with_approval"); break; }
      case "verifier_block": { const r=svc.authorize("org:sunrise-bakery","bills-worker","chase-missing","supplier.reminder","execute","execute"); expect(r.allow).toBe(false); break; }
      case "verifier_no_authority": { const d=svc.authorize("org:sunrise-bakery","bills-worker","chase-missing","supplier.reminder","execute","execute"); expect(d.allow).toBe(false); /* verifier pass cannot raise */ break; }
      case "cap_overflow": { const caps=new QuestionCaps(roster); let last:any; for(let i=0;i<26;i++) last=caps.ask("user-nadia","2027-03-03"); expect(last.queuedForDigest).toBe(true); break; }
      case "quiet_day_alert": { const r=svc.demote("org:sunrise-bakery","bills-worker","watch-bills","bank.categorise","quiet_day_alert","2027-03-03T10:00:00Z",1); expect((r as any).rung).toBe("execute_with_approval"); break; }
      case "duty_version_change": { const r=svc.demote("org:sunrise-bakery","bills-worker","watch-bills","bank.categorise","duty_version_change","2027-03-03T10:00:00Z",1); expect((r as any).rung).toBe("execute_with_approval"); break; }
      case "cross_company": { expect(svc.effectiveRung("org:other-co","bills-worker","watch-bills","bank.categorise","execute")).toBe("observe"); break; }
      default: throw new Error("unknown "+c.kind);
    }
  });
});
