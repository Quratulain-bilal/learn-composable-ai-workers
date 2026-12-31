import type { StopRegistry, StopSwitch } from "../contracts/stop";

export type HeldWake = { id:string; companyId:string; workerId:string; kind:"schedule"|"event"|"handoff"|"a2a"; at:string; summary:string };
export type StopDecision = { allow:boolean; reason:string; stopped:boolean };

export class StopService {
  private held: HeldWake[] = [];
  constructor(private registry: StopRegistry | null) {}

  private find(companyId:string, workerId:string): StopSwitch | null {
    if (!this.registry) return null; // unreadable => fail closed
    const specific = this.registry.switches.find(s=>s.companyId===companyId && s.workerId===workerId);
    if (specific) return specific;
    const companyWide = this.registry.switches.find(s=>s.companyId===companyId && !s.workerId);
    return companyWide ?? null;
  }

  isStopped(companyId:string, workerId:string): boolean {
    if (!this.registry) return true; // fail closed
    const sw = this.find(companyId, workerId);
    if (!sw) return false; // no switch means default running (explicit switches exist; missing registry fails closed)
    return sw.state === "stopped";
  }

  authorizeAction(companyId:string, workerId:string, action:string): StopDecision {
    if (!this.registry) return { allow:false, reason:"stop_switch_unreadable", stopped:true };
    if (this.isStopped(companyId,workerId)) return { allow:false, reason:`stopped:${action}`, stopped:true };
    return { allow:true, reason:"running", stopped:false };
  }

  intakeWake(wake: HeldWake): { accepted:boolean; held:boolean; reason:string } {
    if (!this.registry) { this.held.push(wake); return { accepted:false, held:true, reason:"stop_switch_unreadable" }; }
    if (this.isStopped(wake.companyId, wake.workerId)) { this.held.push(wake); return { accepted:false, held:true, reason:"worker_stopped" }; }
    return { accepted:true, held:false, reason:"running" };
  }

  listHeld(companyId?:string, workerId?:string) {
    return this.held.filter(h => (!companyId || h.companyId===companyId) && (!workerId || h.workerId===workerId));
  }

  resume(companyId:string, workerId:string, by:string, at:string) {
    if (!this.registry) throw new Error("stop_switch_unreadable");
    const sw = this.find(companyId,workerId);
    if (!sw) throw new Error("switch_not_found");
    sw.state = "running"; sw.updatedBy = by; sw.updatedAt = at;
    // held wakes are listed for a person; none run silently
    return { resumed:true, held: this.listHeld(companyId,workerId) };
  }

  stop(companyId:string, workerId:string, by:string, at:string, reason?:string) {
    if (!this.registry) throw new Error("stop_switch_unreadable");
    let sw = this.find(companyId,workerId);
    if (!sw) { sw = { version:"stop.v1", companyId, workerId, state:"stopped", updatedBy:by, updatedAt:at, reason }; this.registry.switches.push(sw); }
    else { sw.state="stopped"; sw.updatedBy=by; sw.updatedAt=at; sw.reason=reason; }
    return { stopped:true };
  }
}
