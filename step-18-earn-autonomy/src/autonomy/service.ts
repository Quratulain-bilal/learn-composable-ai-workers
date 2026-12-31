import { Roster } from "../contracts/roster";
import { AutonomyLedger, LedgerEntry, RUNG_ORDER, minRung, type Rung } from "../contracts/autonomy";

export type Decision = { allow:boolean; rung:Rung; reason:string; needsApproval?:boolean };
export type DemotionReason = "correction"|"safety_failure"|"runtime_change"|"model_change"|"duty_version_change"|"quiet_day_alert"|"manual";

export class AutonomyService {
  constructor(private roster: Roster, private ledger: AutonomyLedger) {}

  getEntry(companyId:string, workerId:string, dutyId:string, actionType:string) {
    return this.ledger.entries.find(e=>e.companyId===companyId && e.workerId===workerId && e.dutyId===dutyId && e.actionType===actionType) ?? null;
  }

  effectiveRung(companyId:string, workerId:string, dutyId:string, actionType:string, manifestCeiling:Rung): Rung {
    const e = this.getEntry(companyId,workerId,dutyId,actionType);
    if (!e) return "observe"; // missing => observe
    if (e.companyId !== companyId) return "observe";
    return minRung(minRung(e.rung, e.ceiling), manifestCeiling);
  }

  authorize(companyId:string, workerId:string, dutyId:string, actionType:string, manifestCeiling:Rung, wants:"observe"|"recommend"|"draft"|"execute"): Decision {
    // unreadable ledger case handled by caller passing null ledger -> observe; here missing entry => observe
    const rung = this.effectiveRung(companyId,workerId,dutyId,actionType,manifestCeiling);
    if (wants==="execute") {
      if (rung==="execute") return { allow:true, rung, reason:"earned_execute" };
      if (rung==="execute_with_approval") return { allow:false, rung, reason:"needs_approval", needsApproval:true };
      return { allow:false, rung, reason:"unearned_rung" };
    }
    const order = RUNG_ORDER[rung];
    const need = wants==="observe"?0:wants==="recommend"?1:2;
    if (order >= need) return { allow:true, rung, reason:"allowed" };
    return { allow:false, rung, reason:"unearned_rung" };
  }

  promote(entry: Omit<LedgerEntry,"rung"> & { from:Rung; to:Rung; grantedByPerson:string; evidence:string[]; self?:boolean }) {
    if (entry.self || entry.grantedByPerson === entry.workerId) return { ok:false as const, reason:"self_grant_forbidden" };
    const person = this.roster.people.find(p=>p.id===entry.grantedByPerson);
    if (!person) return { ok:false as const, reason:"granter_not_in_roster" };
    if (!person.canGrant.includes(entry.actionType) && !person.canGrant.includes("*")) return { ok:false as const, reason:"granter_not_allowed" };
    if (RUNG_ORDER[entry.to] - RUNG_ORDER[entry.from] !== 1) return { ok:false as const, reason:"must_promote_one_rung" };
    if (RUNG_ORDER[entry.to] > RUNG_ORDER[entry.ceiling]) return { ok:false as const, reason:"above_ceiling" };
    if (!entry.evidence || entry.evidence.length===0) return { ok:false as const, reason:"missing_evidence" };
    const existing = this.getEntry(entry.companyId,entry.workerId,entry.dutyId,entry.actionType);
    const rec: LedgerEntry = { companyId:entry.companyId, workerId:entry.workerId, dutyId:entry.dutyId, actionType:entry.actionType, rung:entry.to, ceiling:entry.ceiling, grantedBy:entry.grantedByPerson, evidence:entry.evidence, updatedAt:entry.updatedAt };
    if (existing) Object.assign(existing, rec); else this.ledger.entries.push(rec);
    return { ok:true as const, entry: rec };
  }

  demote(companyId:string, workerId:string, dutyId:string, actionType:string, reason:DemotionReason, at:string, steps=1) {
    const e = this.getEntry(companyId,workerId,dutyId,actionType);
    if (!e) return { ok:false as const, reason:"missing_entry" };
    const order = Math.max(0, RUNG_ORDER[e.rung] - steps);
    const rung = (Object.keys(RUNG_ORDER) as Rung[]).find(r=>RUNG_ORDER[r]===order) ?? "observe";
    e.rung = rung; e.updatedAt = at; e.evidence = [...e.evidence, `demotion:${reason}:${at}`];
    return { ok:true as const, rung, reason };
  }

  demoteAllForWorker(companyId:string, workerId:string, reason:DemotionReason, at:string, steps=1) {
    return this.ledger.entries.filter(e=>e.companyId===companyId && e.workerId===workerId).map(e=>this.demote(companyId,workerId,e.dutyId,e.actionType,reason,at,steps));
  }
}

export class QuestionCaps {
  private counts = new Map<string, number>();
  constructor(private readonly roster:Roster) {}
  ask(personId:string, atDay:string) {
    const p = this.roster.people.find(x=>x.id===personId);
    const cap = p?.dailyQuestionCap ?? 25;
    const key = `${personId}::${atDay}`;
    const n = (this.counts.get(key) ?? 0) + 1;
    this.counts.set(key,n);
    if (n > cap) return { ok:false as const, queuedForDigest:true, reason:"cap_reached" };
    return { ok:true as const, queuedForDigest:false };
  }
}
