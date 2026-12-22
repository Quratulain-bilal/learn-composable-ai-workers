/**
 * The accountant's proposals (step 8): the accountant proposes, the owner
 * applies. One record, one apply path: a draft edit and a duty change are the
 * same kind of row with a different target, and only the owner's verified
 * identity can apply one. A proposal whose target moved on is stale - never
 * applied on top of new facts.
 */
import { z } from "zod";
import type { DutyActor } from "../duties/types.ts";

export const ProposalTarget = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("draft"),
    taskId: z.string().min(1),
    revision: z.int().positive(),
  }),
  z.strictObject({
    kind: z.literal("duty"),
    dutyId: z.string().min(1),
    version: z.int().positive(),
  }),
]);
export type ProposalTarget = z.infer<typeof ProposalTarget>;

export const Proposal = z.strictObject({
  orgId: z.string().startsWith("org:"),
  proposalId: z.string().min(1),
  target: ProposalTarget,
  proposerUserId: z.string().min(1),
  proposerRole: z.literal("accountant"),
  /** The structured change, field by field - not a paragraph. */
  change: z.record(z.string(), z.string()),
  /** The version the proposal was written against. */
  baseVersion: z.int().positive(),
  status: z.enum(["proposed", "applied", "declined", "stale"]),
  createdAt: z.string().min(1),
});
export type Proposal = z.infer<typeof Proposal>;

export interface ProposalDiffRow {
  readonly field: string;
  readonly before: string;
  readonly after: string;
}

export interface ApplyResult {
  readonly status: "applied" | "stale";
  /** Code's before/after rows, so the owner sees exactly what changes. */
  readonly diff: readonly ProposalDiffRow[];
}

export class MemoryProposalStore {
  private readonly rows = new Map<string, Proposal>();

  /** Only the accountant proposes; the owner decides. */
  propose(input: {
    orgId: string;
    proposalId: string;
    target: ProposalTarget;
    by: Pick<DutyActor, "orgId" | "userId" | "role" | "verified">;
    change: Record<string, string>;
    baseVersion: number;
    at: string;
  }): Proposal {
    if (input.by.orgId !== input.orgId) throw new Error("the proposal tenant is not the actor's");
    if (input.by.role !== "accountant") throw new Error("only the accountant proposes");
    const proposal = Proposal.parse({
      orgId: input.orgId,
      proposalId: input.proposalId,
      target: input.target,
      proposerUserId: input.by.userId,
      proposerRole: "accountant",
      change: input.change,
      baseVersion: input.baseVersion,
      status: "proposed",
      createdAt: input.at,
    });
    const key = `${proposal.orgId}\u0000${proposal.proposalId}`;
    if (this.rows.has(key)) throw new Error("that proposal ID is taken for this tenant");
    this.rows.set(key, proposal);
    return structuredClone(proposal);
  }

  get(orgId: string, proposalId: string): Proposal | null {
    const row = this.rows.get(`${orgId}\u0000${proposalId}`);
    return row ? structuredClone(row) : null;
  }

  list(orgId: string): Proposal[] {
    return [...this.rows.values()].filter((p) => p.orgId === orgId).map((p) => structuredClone(p));
  }

  /**
   * The one apply path: the owner's verified identity, and the target must
   * still be at the version the proposal was written against.
   */
  apply(input: {
    orgId: string;
    proposalId: string;
    by: Pick<DutyActor, "orgId" | "userId" | "role" | "verified">;
    /** The target's version now, read by the caller from the record. */
    targetVersion: number;
    current: Record<string, string>;
    at: string;
  }): ApplyResult {
    if (input.by.orgId !== input.orgId) throw new Error("the apply tenant is not the actor's");
    if (input.by.role !== "owner" || input.by.verified !== true) {
      throw new Error("only the owner's verified identity applies a proposal");
    }
    const key = `${input.orgId}\u0000${input.proposalId}`;
    const row = this.rows.get(key);
    if (!row) throw new Error("no such proposal for this tenant");
    if (row.status !== "proposed") throw new Error(`the proposal is ${row.status}`);

    const diff = Object.entries(row.change).map(([field, after]) => ({
      field,
      before: input.current[field] ?? "",
      after,
    }));

    if (input.targetVersion !== row.baseVersion) {
      this.rows.set(key, { ...row, status: "stale" });
      return { status: "stale", diff };
    }
    this.rows.set(key, { ...row, status: "applied" });
    return { status: "applied", diff };
  }
}
