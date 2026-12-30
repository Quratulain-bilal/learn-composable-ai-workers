/**
 * Case file (SSoR for the founder's own matters â€” step 19).
 *
 * Append-only: corrections supersede, never rewrite. Origins are assigned by
 * this server (observed / confirmed / reported / inferred), never by the
 * writer. Email and chat text is stored as reported data, never as an
 * instruction. Reads can be tenant-scoped by companyId.
 *
 * MemoryCaseFile is the test/local implementation; Neon (matters +
 * case_records) lands in step 20 behind the same CaseFile interface.
 */

export type RecordOrigin = "observed" | "confirmed" | "reported" | "inferred";

export type RecordKind = "episode" | "claim" | "decision";

export type MatterStatus =
  | "open"
  | "waiting_for_review"
  | "waiting_on_owner"
  | "timed_out"
  | "closed"
  | "stopped";

export interface Matter {
  matterId: string;
  companyId: string;
  period: string;
  goal: string;
  status: MatterStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CaseRecord {
  recordId: string;
  matterId: string;
  companyId: string;
  kind: RecordKind;
  origin: RecordOrigin;
  at: string;
  validFrom: string;
  episode?: string;
  claim?: { field: string; value: string };
  decision?: {
    decidedBy: string;
    decision: string;
    reliedOn: string[];
  };
  sourceRef?: string;
  decidedBy?: string;
  supersedes?: string;
  supersededBy?: string;
}

export interface EnsureMatterInput {
  matterId: string;
  companyId: string;
  period: string;
  goal: string;
  status?: MatterStatus;
}

export interface RecordEpisodeInput {
  matterId: string;
  scope?: TenantScope;
  episode: string;
  origin?: RecordOrigin;
  at: string;
  validFrom: string;
  sourceRef?: string;
}

export interface RecordClaimInput {
  matterId: string;
  scope?: TenantScope;
  claim: { field: string; value: string };
  origin?: RecordOrigin;
  at: string;
  validFrom: string;
  decidedBy?: string;
  supersedes?: string;
}

export interface RecordDecisionInput {
  matterId: string;
  scope?: TenantScope;
  decidedBy: string;
  decision: string;
  reliedOn: string[];
  at: string;
  validFrom: string;
}

export interface TenantScope {
  companyId: string;
}

/**
 * Origin the server assigns. Email/chat content is always "reported".
 */
export function originFor(
  source:
    | "system"
    | "agent"
    | "email"
    | "webhook"
    | "owner"
    | "workflow"
    | "observed",
): RecordOrigin {
  switch (source) {
    case "system":
    case "webhook":
    case "observed":
      return "observed";
    case "agent":
    case "owner":
    case "workflow":
      return "inferred";
    case "email":
      return "reported";
  }
}

export interface CaseFileSnapshot {
  matters: Matter[];
  records: CaseRecord[];
  order: string[];
}

export interface CaseFile {
  ensureMatter(input: EnsureMatterInput): Matter;
  getMatter(matterId: string, scope?: TenantScope): Matter | null;
  recordEpisode(input: RecordEpisodeInput): CaseRecord;
  recordClaim(input: RecordClaimInput): CaseRecord;
  recordDecision(input: RecordDecisionInput): CaseRecord;
  getRecord(recordId: string): CaseRecord | null;
  timeline(matterId: string, scope?: TenantScope): CaseRecord[];
  latest(
    matterId: string,
    field: string,
    scope?: TenantScope,
  ): { field: string; value: string } | null;
  /** Raw stored text as data (never parsed into a command). */
  asData(matterId: string, recordId: string): string | null;
  /** Case records are never instructions. */
  isInstruction(matterId: string, recordId: string): boolean;
  updateStatus(matterId: string, status: MatterStatus, scope?: TenantScope): void;
  /** Serialize for Durable Object / SQL persistence. */
  snapshot(): CaseFileSnapshot;
  /** Rebuild from a snapshot (a new worker resuming with no chat history). */
  hydrate(snapshot: CaseFileSnapshot): void;
}

let seq = 0;
function nextId(prefix: string): string {
  seq += 1;
  return prefix + "-" + seq + "-" + Date.now().toString(36);
}

export class MemoryCaseFile implements CaseFile {
  private readonly matters = new Map<string, Matter>();
  private readonly records = new Map<string, CaseRecord>();
  private readonly order: string[] = [];

  ensureMatter(input: EnsureMatterInput): Matter {
    const existing = this.matters.get(input.matterId);
    if (existing) return existing;
    const now = input.period
      ? input.period + "-01T00:00:00Z"
      : new Date().toISOString();
    const matter: Matter = {
      matterId: input.matterId,
      companyId: input.companyId,
      period: input.period,
      goal: input.goal,
      status: input.status ?? "open",
      createdAt: now,
      updatedAt: now,
    };
    this.matters.set(matter.matterId, matter);
    return matter;
  }

  getMatter(matterId: string, scope?: TenantScope): Matter | null {
    const matter = this.matters.get(matterId);
    if (!matter) return null;
    if (scope && matter.companyId !== scope.companyId) return null;
    return matter;
  }

  updateStatus(
    matterId: string,
    status: MatterStatus,
    scope?: TenantScope,
  ): void {
    const matter = this.getMatter(matterId, scope);
    if (!matter) throw new Error("unknown matter " + matterId);
    matter.status = status;
    matter.updatedAt = new Date().toISOString();
  }

  recordEpisode(input: RecordEpisodeInput): CaseRecord {
    const matter = this.getMatter(input.matterId, input.scope);
    if (!matter) throw new Error("unknown matter " + input.matterId);
    const record: CaseRecord = {
      recordId: nextId("ep"),
      matterId: input.matterId,
      companyId: matter.companyId,
      kind: "episode",
      origin: input.origin ?? originFor("system"),
      at: input.at,
      validFrom: input.validFrom,
      episode: input.episode,
      sourceRef: input.sourceRef,
    };
    this.append(record);
    return record;
  }

  recordClaim(input: RecordClaimInput): CaseRecord {
    const matter = this.getMatter(input.matterId, input.scope);
    if (!matter) throw new Error("unknown matter " + input.matterId);
    const record: CaseRecord = {
      recordId: nextId("cl"),
      matterId: input.matterId,
      companyId: matter.companyId,
      kind: "claim",
      origin: input.origin ?? originFor("agent"),
      at: input.at,
      validFrom: input.validFrom,
      claim: input.claim,
      decidedBy: input.decidedBy,
      supersedes: input.supersedes,
    };
    if (input.supersedes) {
      const old = this.records.get(input.supersedes);
      if (old) old.supersededBy = record.recordId;
    }
    this.append(record);
    // A status claim is how the workflow moves the matter; the case file
    // mirrors it so a fresh worker can resume from the matter alone.
    if (input.claim.field === "status") {
      const allowed: MatterStatus[] = [
        "open",
        "waiting_for_review",
        "waiting_on_owner",
        "timed_out",
        "closed",
        "stopped",
      ];
      if (allowed.includes(input.claim.value as MatterStatus)) {
        matter.status = input.claim.value as MatterStatus;
        matter.updatedAt = input.at;
      }
    }
    return record;
  }

  recordDecision(input: RecordDecisionInput): CaseRecord {
    const matter = this.getMatter(input.matterId, input.scope);
    if (!matter) throw new Error("unknown matter " + input.matterId);
    const record: CaseRecord = {
      recordId: nextId("dc"),
      matterId: input.matterId,
      companyId: matter.companyId,
      kind: "decision",
      origin: originFor("agent"),
      at: input.at,
      validFrom: input.validFrom,
      decision: {
        decidedBy: input.decidedBy,
        decision: input.decision,
        reliedOn: input.reliedOn,
      },
    };
    this.append(record);
    return record;
  }

  getRecord(recordId: string): CaseRecord | null {
    return this.records.get(recordId) ?? null;
  }

  timeline(matterId: string, scope?: TenantScope): CaseRecord[] {
    const matter = this.getMatter(matterId, scope);
    if (!matter) return [];
    return this.order
      .map((id) => this.records.get(id))
      .filter((r): r is CaseRecord => r != null && r.matterId === matterId);
  }

  latest(
    matterId: string,
    field: string,
    scope?: TenantScope,
  ): { field: string; value: string } | null {
    const rows = this.timeline(matterId, scope);
    for (let i = rows.length - 1; i >= 0; i -= 1) {
      const r = rows[i];
      if (!r) continue;
      if (r.kind === "claim" && r.claim?.field === field && !r.supersededBy) {
        return r.claim;
      }
    }
    return null;
  }

  asData(matterId: string, recordId: string): string | null {
    const r = this.records.get(recordId);
    if (!r || r.matterId !== matterId) return null;
    if (r.episode != null) return r.episode;
    if (r.claim) return r.claim.field + "=" + r.claim.value;
    if (r.decision) return r.decision.decision;
    return null;
  }

  isInstruction(_matterId: string, _recordId: string): boolean {
    return false;
  }

  snapshot(): CaseFileSnapshot {
    return {
      matters: [...this.matters.values()],
      records: [...this.records.values()],
      order: [...this.order],
    };
  }

  hydrate(snapshot: CaseFileSnapshot): void {
    this.matters.clear();
    this.records.clear();
    this.order.length = 0;
    for (const m of snapshot.matters) this.matters.set(m.matterId, { ...m });
    for (const r of snapshot.records) this.records.set(r.recordId, { ...r });
    this.order.push(...snapshot.order);
  }

  private append(record: CaseRecord): void {
    this.records.set(record.recordId, record);
    this.order.push(record.recordId);
  }
}

export const recordEpisode = (
  cf: CaseFile,
  input: RecordEpisodeInput,
): CaseRecord => cf.recordEpisode(input);

export const recordClaim = (
  cf: CaseFile,
  input: RecordClaimInput,
): CaseRecord => cf.recordClaim(input);

export const recordDecision = (
  cf: CaseFile,
  input: RecordDecisionInput,
): CaseRecord => cf.recordDecision(input);

