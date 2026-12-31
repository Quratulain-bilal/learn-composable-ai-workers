import { DurableObject } from "cloudflare:workers";
import {
  MemoryCaseFile,
  type CaseFile,
  type CaseFileSnapshot,
  type EnsureMatterInput,
  type Matter,
  type MatterStatus,
  type RecordClaimInput,
  type RecordDecisionInput,
  type RecordEpisodeInput,
  type CaseRecord,
  type TenantScope,
} from "./ssor/case-file";

/**
 * Case file Durable Object (step 19): one object per matter
 * (`company:<cid>:close:<yyyy-mm>`). Persists the append-only SSoR so a
 * restarted Workflow or a brand-new worker resumes from the case file alone.
 * Neon (matters + case_records with RLS) replaces this storage in step 20;
 * the CaseFile contract stays the same.
 */
export class CaseFileDO extends DurableObject<Record<string, never>> {
  private cache: MemoryCaseFile | null = null;

  constructor(ctx: DurableObjectState, env: Record<string, never>) {
    super(ctx, env);
  }

  private async load(): Promise<CaseFile> {
    if (this.cache) return this.cache;
    const snapshot = await this.ctx.storage.get<CaseFileSnapshot>("snapshot");
    const cf = new MemoryCaseFile();
    if (snapshot) cf.hydrate(snapshot);
    this.cache = cf;
    return cf;
  }

  private async save(cf: CaseFile): Promise<void> {
    await this.ctx.storage.put("snapshot", cf.snapshot());
  }

  async ensureMatter(input: EnsureMatterInput): Promise<Matter> {
    const cf = await this.load();
    const matter = cf.ensureMatter(input);
    await this.save(cf);
    return matter;
  }

  async getMatter(
    matterId: string,
    scope?: TenantScope,
  ): Promise<Matter | null> {
    const cf = await this.load();
    return cf.getMatter(matterId, scope);
  }

  async recordEpisode(input: RecordEpisodeInput): Promise<CaseRecord> {
    const cf = await this.load();
    const rec = cf.recordEpisode(input);
    await this.save(cf);
    return rec;
  }

  async recordClaim(input: RecordClaimInput): Promise<CaseRecord> {
    const cf = await this.load();
    const rec = cf.recordClaim(input);
    await this.save(cf);
    return rec;
  }

  async recordDecision(input: RecordDecisionInput): Promise<CaseRecord> {
    const cf = await this.load();
    const rec = cf.recordDecision(input);
    await this.save(cf);
    return rec;
  }

  async updateStatus(
    matterId: string,
    status: MatterStatus,
    scope?: TenantScope,
  ): Promise<void> {
    const cf = await this.load();
    cf.updateStatus(matterId, status, scope);
    await this.save(cf);
  }

  async timeline(
    matterId: string,
    scope?: TenantScope,
  ): Promise<CaseRecord[]> {
    const cf = await this.load();
    return cf.timeline(matterId, scope);
  }

  async getRecord(recordId: string): Promise<CaseRecord | null> {
    const cf = await this.load();
    return cf.getRecord(recordId);
  }

  async snapshot(): Promise<CaseFileSnapshot> {
    const cf = await this.load();
    return cf.snapshot();
  }
}
