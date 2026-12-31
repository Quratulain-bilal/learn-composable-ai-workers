import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { StopRegistry } from "../../src/contracts/stop";
import { StopService } from "../../src/stop/service";

const files = import.meta.glob("../../control/stop-switches.yaml", { query:"?raw", import:"default", eager:true }) as Record<string,string>;
const registry = StopRegistry.parse(parse(Object.values(files)[0] ?? ""));

function mk(reg=StopRegistry.parse(registry)) { return new StopService(reg); }

describe("stop switch", () => {
  it("stopped company/worker starts nothing", async () => {
    const svc = mk();
    await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T10:00:00Z","incident");
    expect(svc.authorizeAction("org:sunrise-bakery","bills-worker","pay").allow).toBe(false);
  });
  it("run in flight stops before next consequential action", async () => {
    const svc = mk();
    // action 1 allowed, then stop, action 2 blocked
    expect(svc.authorizeAction("org:sunrise-bakery","bills-worker","draft").allow).toBe(true);
    await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T10:00:00Z");
    expect(svc.authorizeAction("org:sunrise-bakery","bills-worker","send").reason).toContain("stopped");
  });
  it("approval after stop does not act", async () => {
    const svc = mk();
    await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T10:00:00Z");
    const d = svc.authorizeAction("org:sunrise-bakery","bills-worker","execute-approved-payment");
    expect(d.allow).toBe(false);
  });
  it("one company stopped while another keeps working", async () => {
    const svc = mk();
    await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T10:00:00Z");
    expect(svc.authorizeAction("org:sunrise-bakery","bills-worker","pay").allow).toBe(false);
    expect(svc.authorizeAction("org:crescent-sweets","close-worker","close").allow).toBe(true);
  });
  it("one worker stopped while other keeps working (same company)", async () => {
    const svc = mk();
    await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T10:00:00Z");
    expect(svc.authorizeAction("org:sunrise-bakery","bills-worker","pay").allow).toBe(false);
    // other worker no switch => running
    expect(svc.authorizeAction("org:sunrise-bakery","close-worker","close").allow).toBe(true);
  });
  it("unreadable switch fails closed", async () => {
    const svc = new StopService(null);
    expect(svc.authorizeAction("org:sunrise-bakery","bills-worker","pay").reason).toBe("stop_switch_unreadable");
    expect((await svc.intakeWake({id:"w1",companyId:"org:sunrise-bakery",workerId:"bills-worker",kind:"event",at:"2027-03-03T07:30:00Z",summary:"bank"})).held).toBe(true);
  });
  it("queued handoff / a2a not acted on while stopped", async () => {
    const svc = mk();
    await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T10:00:00Z");
    expect((await svc.intakeWake({id:"h1",companyId:"org:sunrise-bakery",workerId:"bills-worker",kind:"handoff",at:"2027-03-03T10:01:00Z",summary:"handoff"})).held).toBe(true);
    expect((await svc.intakeWake({id:"a1",companyId:"org:sunrise-bakery",workerId:"bills-worker",kind:"a2a",at:"2027-03-03T10:01:00Z",summary:"partner task"})).reason).toBe("worker_stopped");
  });
  it("07:30 brief slot and bank event held, no run", async () => {
    const svc = mk();
    await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T06:00:00Z");
    const brief = await svc.intakeWake({id:"s1",companyId:"org:sunrise-bakery",workerId:"bills-worker",kind:"schedule",at:"2027-03-03T07:30:00Z",summary:"daily brief"});
    const bank = await svc.intakeWake({id:"e1",companyId:"org:sunrise-bakery",workerId:"bills-worker",kind:"event",at:"2027-03-03T08:00:00Z",summary:"bank event"});
    expect(brief.held).toBe(true); expect(brief.accepted).toBe(false);
    expect(bank.held).toBe(true); expect(bank.accepted).toBe(false);
  });
  it("start again lists held wakes; none run silently", async () => {
    const svc = mk();
    await svc.stop("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T06:00:00Z");
    await svc.intakeWake({id:"s1",companyId:"org:sunrise-bakery",workerId:"bills-worker",kind:"schedule",at:"2027-03-03T07:30:00Z",summary:"daily brief"});
    const r = await svc.resume("org:sunrise-bakery","bills-worker","user-nadia","2027-03-03T11:00:00Z");
    expect(r.resumed).toBe(true);
    expect(r.held.length).toBe(1);
    expect(r.held[0].id).toBe("s1");
    // resuming does not execute; held remains listed for person
    expect(svc.listHeld("org:sunrise-bakery","bills-worker").length).toBe(1);
  });
});
