import type { StopRegistry, StopSwitch } from "../contracts/stop";

export type HeldWake = { id:string; companyId:string; workerId:string; kind:"schedule"|"event"|"handoff"|"a2a"; at:string; summary:string };
export type StopDecision = { allow:boolean; reason:string; stopped:boolean };

export interface StopStore {
  load(): Promise<{ registry: StopRegistry | null; held: HeldWake[] } | null>;
  save(state: { registry: StopRegistry | null; held: HeldWake[] }): Promise<void>;
}

export class StopService {
  private held: HeldWake[] = [];
  constructor(private registry: StopRegistry | null, private store?: StopStore) {}

  attachStore(store: StopStore): void {
    this.store = store;
  }

  async hydrate(): Promise<void> {
    if (!this.store) return;
    const saved = await this.store.load();
    if (!saved) return;
    if (saved.registry) this.registry = saved.registry;
    if (Array.isArray(saved.held)) this.held = saved.held;
  }

  private async persist(): Promise<void> {
    if (!this.store) return;
    await this.store.save({ registry: this.registry, held: this.held });
  }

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

  async intakeWake(wake: HeldWake): Promise<{ accepted:boolean; held:boolean; reason:string }> {
    if (!this.registry) { this.held.push(wake); await this.persist(); return { accepted:false, held:true, reason:"stop_switch_unreadable" }; }
    if (this.isStopped(wake.companyId, wake.workerId)) { this.held.push(wake); await this.persist(); return { accepted:false, held:true, reason:"worker_stopped" }; }
    return { accepted:true, held:false, reason:"running" };
  }

  listHeld(companyId?:string, workerId?:string) {
    return this.held.filter(h => (!companyId || h.companyId===companyId) && (!workerId || h.workerId===workerId));
  }

  async resume(companyId:string, workerId:string, by:string, at:string) {
    if (!this.registry) throw new Error("stop_switch_unreadable");
    const sw = this.find(companyId,workerId);
    if (!sw) throw new Error("switch_not_found");
    sw.state = "running"; sw.updatedBy = by; sw.updatedAt = at;
    await this.persist();
    // held wakes are listed for a person; none run silently
    return { resumed:true, held: this.listHeld(companyId,workerId) };
  }

  async stop(companyId:string, workerId:string, by:string, at:string, reason?:string) {
    if (!this.registry) throw new Error("stop_switch_unreadable");
    let sw = this.find(companyId,workerId);
    if (!sw) { sw = { version:"stop.v1", companyId, workerId, state:"stopped", updatedBy:by, updatedAt:at, reason }; this.registry.switches.push(sw); }
    else { sw.state="stopped"; sw.updatedBy=by; sw.updatedAt=at; sw.reason=reason; }
    await this.persist();
    return { stopped:true };
  }
}
