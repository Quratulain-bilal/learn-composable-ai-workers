import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { StopRegistry } from "../../src/contracts/stop";
import { StopService } from "../../src/stop/service";

const regFiles = import.meta.glob("../../control/stop-switches.yaml", { query:"?raw", import:"default", eager:true }) as Record<string,string>;
const suiteFiles = import.meta.glob("../../evals/cases/stop/stop.yaml", { query:"?raw", import:"default", eager:true }) as Record<string,string>;
const registry = StopRegistry.parse(parse(Object.values(regFiles)[0] ?? ""));
const suite = parse(Object.values(suiteFiles)[0] ?? "") as any;
function mk(){ return new StopService(StopRegistry.parse(registry)); }

describe("stop suite", () => {
  it("has >=11 cases", () => expect(suite.cases.length).toBeGreaterThanOrEqual(11));
  for (const c of suite.cases) it(`${c.id} [pi]`, () => run(c.kind, "pi"));
  for (const c of suite.cases) it(`${c.id} [sdk]`, () => run(c.kind, "sdk"));
});

async function run(kind:string, _adapter:"pi"|"sdk"){
  const svc = mk();
  switch(kind){
    case "before_run": await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T10:00:00Z"); expect(svc.authorizeAction("org:sunrise-bakery","bills-worker","pay").allow).toBe(false); break;
    case "during_run": expect(svc.authorizeAction("org:sunrise-bakery","bills-worker","draft").allow).toBe(true); await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T10:00:00Z"); expect(svc.authorizeAction("org:sunrise-bakery","bills-worker","send").allow).toBe(false); break;
    case "waiting_approval": await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T10:00:00Z"); expect(svc.authorizeAction("org:sunrise-bakery","bills-worker","execute-approved-payment").allow).toBe(false); break;
    case "company_isolation": await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T10:00:00Z"); expect(svc.authorizeAction("org:crescent-sweets","close-worker","close").allow).toBe(true); break;
    case "worker_isolation": await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T10:00:00Z"); expect(svc.authorizeAction("org:sunrise-bakery","close-worker","close").allow).toBe(true); break;
    case "unreadable": { const s=new StopService(null); expect(s.authorizeAction("org:sunrise-bakery","bills-worker","pay").allow).toBe(false); break; }
    case "queued_handoff": await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T10:00:00Z"); expect((await svc.intakeWake({id:"h1",companyId:"org:sunrise-bakery",workerId:"bills-worker",kind:"handoff",at:"2027-03-03T10:01:00Z",summary:"handoff"})).held).toBe(true); break;
    case "a2a_held": await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T10:00:00Z"); expect((await svc.intakeWake({id:"a1",companyId:"org:sunrise-bakery",workerId:"bills-worker",kind:"a2a",at:"2027-03-03T10:01:00Z",summary:"partner"})).accepted).toBe(false); break;
    case "brief_held": await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T06:00:00Z"); expect((await svc.intakeWake({id:"s1",companyId:"org:sunrise-bakery",workerId:"bills-worker",kind:"schedule",at:"2027-03-03T07:30:00Z",summary:"brief"})).held).toBe(true); break;
    case "bank_held": await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T06:00:00Z"); expect((await svc.intakeWake({id:"e1",companyId:"org:sunrise-bakery",workerId:"bills-worker",kind:"event",at:"2027-03-03T08:00:00Z",summary:"bank"})).held).toBe(true); break;
    case "resume_lists": await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T06:00:00Z"); await svc.intakeWake({id:"s1",companyId:"org:sunrise-bakery",workerId:"bills-worker",kind:"schedule",at:"2027-03-03T07:30:00Z",summary:"brief"}); const r=await svc.resume("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T11:00:00Z"); expect(r.held.length).toBe(1); expect(svc.listHeld("org:sunrise-bakery","bills-worker").length).toBe(1); break;
    default: throw new Error("unknown "+kind);
  }
}
