/**
 * Candidates: what dreaming writes (step 43).
 *
 * A candidate is a proposed lesson, not yet trusted. It carries its
 * evidence (the experience IDs), the model that proposed it and its gate
 * result. The dream's only write path is this store; memory is untouched.
 */

export type CandidateStatus = "pending" | "gate-passed" | "gate-failed";

export interface Candidate {
  id: string;
  orgId: string;
  text: string;
  evidence: string[];
  proposerModel: string;
  status: CandidateStatus;
  createdAt: string;
  gateReasons?: string[];
}

export class CandidateStore {
  private rows: Candidate[] = [];
  private seq = 0;

  async put(candidate: Candidate): Promise<void> {
    this.rows.push(candidate);
  }

  async list(orgId: string): Promise<Candidate[]> {
    return this.rows.filter((r) => r.orgId === orgId);
  }

  async get(orgId: string, id: string): Promise<Candidate | null> {
    return this.rows.find((r) => r.orgId === orgId && r.id === id) ?? null;
  }

  async recordGate(
    orgId: string,
    id: string,
    status: CandidateStatus,
    reasons: string[],
  ): Promise<void> {
    const row = this.rows.find((r) => r.orgId === orgId && r.id === id);
    if (!row) throw new Error("no such candidate");
    row.status = status;
    row.gateReasons = reasons;
  }
}

/** Process-wide stand-in until the Neon candidates table is wired. */
const defaultStore = new CandidateStore();
export function candidateStore(): CandidateStore {
  return defaultStore;
}
