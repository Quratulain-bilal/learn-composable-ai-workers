/**
 * The experience record (step 43): one row per finished assignment — what
 * came in, what the worker did, what a person accepted or corrected, cost
 * and correlation ID. This is what dreaming reads; it is never a lesson by
 * itself.
 *
 * A module-level memory store stands in until the Neon table under RLS
 * lands (migration `0042_experience_memory.sql`), same pattern as usage.
 */

export type ExperienceKind = "assignment-run" | "customer-document";

export interface ExperienceRecord {
  id: string;
  orgId: string;
  assignmentId: string;
  correlationId: string;
  kind: ExperienceKind;
  input: string;
  output: string;
  personAction?: { accepted: boolean; note?: string };
  costMicroUsd?: string;
  caseId?: string;
  at: string;
}

export interface ExperienceStore {
  put(record: ExperienceRecord): Promise<void>;
  list(orgId: string): Promise<ExperienceRecord[]>;
  get(orgId: string, id: string): Promise<ExperienceRecord | null>;
  countForAssignment(orgId: string, assignmentId: string): Promise<number>;
}

export class MemoryExperienceStore implements ExperienceStore {
  private rows: ExperienceRecord[] = [];
  private seq = 0;

  async put(record: ExperienceRecord): Promise<void> {
    this.rows.push(record);
  }

  async list(orgId: string): Promise<ExperienceRecord[]> {
    return this.rows.filter((r) => r.orgId === orgId);
  }

  async get(orgId: string, id: string): Promise<ExperienceRecord | null> {
    return this.rows.find((r) => r.orgId === orgId && r.id === id) ?? null;
  }

  async countForAssignment(orgId: string, assignmentId: string): Promise<number> {
    return this.rows.filter((r) => r.orgId === orgId && r.assignmentId === assignmentId).length;
  }
}

export type FinishedAssignmentInput = {
  orgId: string;
  assignmentId: string;
  correlationId: string;
  kind: ExperienceKind;
  input: string;
  output: string;
  personAction?: { accepted: boolean; note?: string };
  costMicroUsd?: string;
  caseId?: string;
  at?: string;
};

/**
 * Record one finished assignment. Idempotent per (company, assignment): a
 * retry never writes a second row, so "one assignment, one experience row"
 * stays true under replay.
 */
export async function recordFinishedAssignment(
  store: ExperienceStore,
  input: FinishedAssignmentInput,
): Promise<ExperienceRecord> {
  const existing = await store.list(input.orgId);
  const duplicate = existing.find((r) => r.assignmentId === input.assignmentId);
  if (duplicate) return duplicate;
  const row: ExperienceRecord = {
    id: `exp-${input.orgId}-${input.assignmentId}`,
    orgId: input.orgId,
    assignmentId: input.assignmentId,
    correlationId: input.correlationId,
    kind: input.kind,
    input: input.input,
    output: input.output,
    ...(input.personAction ? { personAction: input.personAction } : {}),
    ...(input.costMicroUsd ? { costMicroUsd: input.costMicroUsd } : {}),
    ...(input.caseId ? { caseId: input.caseId } : {}),
    at: input.at ?? new Date().toISOString(),
  };
  await store.put(row);
  return row;
}

/** Process-wide stand-in until the Neon table is wired (steps 29-30 pattern). */
const defaultStore = new MemoryExperienceStore();
export function experienceStore(): MemoryExperienceStore {
  return defaultStore;
}
