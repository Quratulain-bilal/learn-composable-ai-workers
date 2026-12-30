/**
 * Approvals (step 11): one approval is bound to tenant, action, parameters,
 * revision hash, approver, expiry and action key. A later revision (a new bank
 * row, an edited draft) changes the hash, and the old approval is stale -
 * rejected, never reused. A double approval is the same action key once. A
 * message is never an approval: there is no path from text to one.
 */
import { z } from "zod";
import type { DutyActor } from "../duties/types.ts";

export const Approval = z.strictObject({
  approvalId: z.string().min(1),
  orgId: z.string().startsWith("org:"),
  actionKey: z.string().min(1),
  action: z.string().min(1),
  parameters: z.record(z.string(), z.union([z.string(), z.number()])),
  revisionHash: z.string().min(1),
  taskId: z.string().min(1),
  revision: z.int().positive(),
  approverUserId: z.string().min(1),
  approverRole: z.literal("owner"),
  approvedAt: z.string().min(1),
  expiresAt: z.string().min(1),
});
export type Approval = z.infer<typeof Approval>;

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The hash covers exactly what would be executed: tenant, action, parameters, revision. */
export async function revisionHash(input: {
  orgId: string;
  action: string;
  parameters: Record<string, string | number>;
  taskId: string;
  revision: number;
}): Promise<string> {
  const canonical = JSON.stringify({
    orgId: input.orgId,
    action: input.action,
    parameters: Object.fromEntries(
      Object.entries(input.parameters).sort(([a], [b]) => a.localeCompare(b)),
    ),
    taskId: input.taskId,
    revision: input.revision,
  });
  return sha256Hex(canonical);
}

export type ApproveResult =
  | { readonly ok: true; readonly approval: Approval }
  | { readonly ok: false; readonly reason: string };

export class MemoryApprovalStore {
  private readonly rows = new Map<string, Approval>();

  async approve(input: {
    approvalId: string;
    by: DutyActor;
    action: string;
    parameters: Record<string, string | number>;
    taskId: string;
    revision: number;
    now: string;
    ttlMs: number;
  }): Promise<ApproveResult> {
    if (input.by.role !== "owner" || !input.by.verified) {
      return { ok: false, reason: "only the owner's verified identity approves" };
    }
    const hash = await revisionHash({
      orgId: input.by.orgId,
      action: input.action,
      parameters: input.parameters,
      taskId: input.taskId,
      revision: input.revision,
    });
    const actionKey = `${input.by.orgId}\u0000${input.taskId}\u0000${input.action}\u0000${hash.slice(0, 16)}`;
    const existing = [...this.rows.values()].find(
      (r) => r.orgId === input.by.orgId && r.actionKey === actionKey,
    );
    // A double approval is the same approval once.
    if (existing) return { ok: true, approval: structuredClone(existing) };
    const approval = Approval.parse({
      approvalId: input.approvalId,
      orgId: input.by.orgId,
      actionKey,
      action: input.action,
      parameters: input.parameters,
      revisionHash: hash,
      taskId: input.taskId,
      revision: input.revision,
      approverUserId: input.by.userId,
      approverRole: "owner",
      approvedAt: input.now,
      expiresAt: new Date(Date.parse(input.now) + input.ttlMs).toISOString(),
    });
    this.rows.set(`${approval.orgId}\u0000${approval.approvalId}`, approval);
    return { ok: true, approval: structuredClone(approval) };
  }

  /**
   * Verify at execution: the approval must still match the exact revision
   * and parameters, and it must not be expired. Anything else is stale.
   */
  async verify(input: {
    approvalId: string;
    orgId: string;
    action: string;
    parameters: Record<string, string | number>;
    taskId: string;
    revision: number;
    now: string;
  }): Promise<{ ok: boolean; reason?: string }> {
    const approval = this.rows.get(`${input.orgId}\u0000${input.approvalId}`);
    if (!approval) return { ok: false, reason: "no such approval for this tenant" };
    if (Date.parse(input.now) >= Date.parse(approval.expiresAt)) {
      return { ok: false, reason: "the approval is expired" };
    }
    const hash = await revisionHash({
      orgId: input.orgId,
      action: input.action,
      parameters: input.parameters,
      taskId: input.taskId,
      revision: input.revision,
    });
    if (hash !== approval.revisionHash) {
      return { ok: false, reason: "the revision changed: the approval is stale" };
    }
    return { ok: true };
  }
}

/**
 * A message is never an approval. This exists so the rule has one place to
 * point at: it refuses every text, whatever it says.
 */
export function approveFromText(_input: { text: string }): { ok: false; reason: string } {
  return { ok: false, reason: "a message is never an approval" };
}
