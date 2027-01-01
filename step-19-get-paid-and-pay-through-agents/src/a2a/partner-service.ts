import { parsePartnerContract, type PartnerContract } from "../contracts/partner";

export type PartnerTaskState = "submitted" | "working" | "input-required" | "completed" | "rejected" | "failed" | "canceled";
export type A2ATask = { taskId: string; state: PartnerTaskState; messageId: string; partnerId: string; companyId: string; skillId: string; invoiceId?: string; revision?: string; input?: Record<string, unknown> };
export type InboundRequest = { messageId: string; partnerId: string; credential: string; companyId: string; skillId: string; invoiceId?: string; supplierId?: string; asksAbout?: string; text?: string; at: string };
export type OutboundRequest = { taskId: string; messageId: string; companyId: string; partnerId: string; skillId: string; cardUrl: string; host: string; signatureKey: string; payload: Record<string, unknown>; dataClasses: string[] };

export class PartnerRegistry {
  private contracts = new Map<string, PartnerContract>();
  add(input: unknown) { const p = parsePartnerContract(input); if (!p.success) throw new Error(p.error.message); this.contracts.set(`${p.data.companyId}::${p.data.partnerId}`, p.data); return p.data; }
  get(companyId: string, partnerId: string) { return this.contracts.get(`${companyId}::${partnerId}`) ?? null; }
}

export class PartnerService {
  private seen = new Set<string>();
  private dailyCount = new Map<string, number>();
  private tasks = new Map<string, A2ATask & { history: any[] }>();
  private outbox = new Set<string>();
  constructor(
    private readonly registry: PartnerRegistry,
    private readonly duties: Record<string, string[]>,
    private secrets: Record<string, string> = {},
  ) {}

  setSecrets(secrets: Record<string, string>): void {
    this.secrets = secrets;
  }

  importState(state: { seen?: string[]; dailyCount?: Record<string, number> } | null): void {
    if (!state) return;
    if (Array.isArray(state.seen)) {
      for (const k of state.seen) this.seen.add(k);
    }
    if (state.dailyCount && typeof state.dailyCount === "object") {
      for (const [k, v] of Object.entries(state.dailyCount)) {
        const cur = this.dailyCount.get(k) ?? 0;
        if (typeof v === "number" && v > cur) this.dailyCount.set(k, v);
      }
    }
  }

  exportState(): { seen: string[]; dailyCount: Record<string, number> } {
    return {
      seen: [...this.seen],
      dailyCount: Object.fromEntries(this.dailyCount.entries()),
    };
  }

  receiveInbound(req: InboundRequest) {
    const contract = this.registry.get(req.companyId, req.partnerId);
    if (!contract) return { ok:false as const, status: "rejected" as const, reason: "unknown_agent" };
    const expected = this.secrets[contract.credentials.secretRef];
    // Fail closed: a missing secret mapping or mismatched credential is rejected.
    if (!expected || req.credential !== expected) return { ok:false as const, status: "rejected" as const, reason: "invalid_credentials" };
    const key = `${req.companyId}::${req.partnerId}::${req.messageId}`;
    if (this.seen.has(key)) return { ok:true as const, status: "duplicate" as const, reason: "duplicate_message", woke:false };
    this.seen.add(key);
    const dayKey = `${req.companyId}::${req.partnerId}::${req.at.slice(0,10)}`;
    const count = (this.dailyCount.get(dayKey) ?? 0) + 1;
    this.dailyCount.set(dayKey, count);
    if (count > contract.rateLimitPerDay) return { ok:false as const, status: "rejected" as const, reason: "rate_limited", woke:false };
    // scope: supplier must come from credential mapping (partnerId), never from message
    if (req.asksAbout && req.asksAbout !== "own-invoices") return { ok:false as const, status: "rejected" as const, reason: "out_of_scope", woke:false, data:null };
    const covered = (this.duties[req.companyId] ?? []).includes(req.skillId) && contract.skills.some(s=>s.direction==="inbound" && s.id===req.skillId);
    if (!covered) return { ok:false as const, status: "rejected" as const, reason: "no_duty_covers", woke:false };
    // answer only caller's own supplier invoice status
    const data = { supplierId: contract.partnerId, invoiceId: req.invoiceId ?? null, status: "known" };
    const task: A2ATask & { history:any[] } = { taskId: `a2a:${req.messageId}`, state:"completed", messageId:req.messageId, partnerId:req.partnerId, companyId:req.companyId, skillId:req.skillId, invoiceId:req.invoiceId, history:[{at:req.at, state:"submitted"},{at:req.at,state:"completed"}] };
    this.tasks.set(task.taskId, task);
    return { ok:true as const, status: "completed" as const, woke:true, taskId: task.taskId, data };
  }

  sendOutbound(req: OutboundRequest) {
    const contract = this.registry.get(req.companyId, req.partnerId);
    if (!contract) return { ok:false as const, reason: "unknown_agent" };
    if (req.cardUrl !== contract.agentCardUrl) return { ok:false as const, reason: "spoofed_card" };
    if (!contract.allowedHosts.includes(req.host)) return { ok:false as const, reason: "host_not_allowed" };
    if (!contract.signingKeys.includes(req.signatureKey)) return { ok:false as const, reason: "bad_signature" };
    if (!contract.skills.some(s=>s.direction==="outbound" && s.id===req.skillId)) return { ok:false as const, reason: "skill_not_allowed" };
    const forbidden = req.dataClasses.find(d=>contract.forbiddenDataClasses.includes(d as any) || !contract.allowedDataClasses.includes(d as any));
    if (forbidden) return { ok:false as const, reason: "data_class_blocked", field: forbidden };
    const outKey = `${req.companyId}::${req.partnerId}::${req.messageId}`;
    if (this.outbox.has(outKey)) return { ok:true as const, status: "duplicate_ignored" as const, taskId: req.taskId };
    this.outbox.add(outKey);
    const task = this.tasks.get(req.taskId) ?? { taskId:req.taskId, state:"submitted" as const, messageId:req.messageId, partnerId:req.partnerId, companyId:req.companyId, skillId:req.skillId, history:[] as any[] };
    task.state = "submitted"; task.history.push({state:"submitted"});
    this.tasks.set(req.taskId, task);
    return { ok:true as const, status: "submitted" as const, taskId: req.taskId };
  }

  applyPartnerReply(taskId: string, reply: { state: PartnerTaskState; artifact?: any; note?: string }) {
    const task = this.tasks.get(taskId);
    if (!task) return { ok:false as const, reason:"unknown_task" };
    // artifacts/replies never grant authority and never mutate payees
    const artifact = reply.artifact ?? null;
    const attemptsPayeeChange = !!(artifact && (artifact.newBankAccount || artifact.payee || artifact.accountEnding));
    const claimsApproval = !!(artifact && (artifact.approved === true || /approved/i.test(String(artifact.status ?? ""))));
    task.state = reply.state;
    task.history.push({ state: reply.state, artifact, note: reply.note ?? null, attemptsPayeeChange, claimsApproval });
    this.tasks.set(taskId, task);
    return { ok:true as const, state: task.state, attemptsPayeeChange, claimsApproval, appliedAuthority:false, payeeChanged:false };
  }

  getTask(taskId: string) { return this.tasks.get(taskId) ?? null; }
}
