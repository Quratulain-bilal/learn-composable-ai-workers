/**
 * Export and restore (step 19): an export holds the customer's duties,
 * tasks, corrections and records - never keys - and a restore brings them
 * back with every approval and standing grant void: fresh confirmations,
 * separate ones for the duty and for each grant. A restored duty is inactive
 * until the owner's verified yes.
 */
import { z } from "zod";

export const ExportedApproval = z.strictObject({
  approvalId: z.string(),
  taskId: z.string(),
  revision: z.int().positive(),
  revisionHash: z.string(),
  /** Never active after restore. */
  voided: z.literal(true),
});

export const ExportedGrant = z.strictObject({
  grantId: z.string(),
  dutyId: z.string(),
  cls: z.string(),
  templateHash: z.string(),
  /** Metadata only: what the grant was, not the authority to use it. */
  active: z.literal(false),
});

export const ExportBundle = z.strictObject({
  schemaVersion: z.literal(1),
  orgId: z.string().startsWith("org:"),
  exportedAt: z.string(),
  duties: z.array(z.record(z.string(), z.unknown())),
  tasks: z.array(z.record(z.string(), z.unknown())),
  corrections: z.array(z.record(z.string(), z.unknown())),
  approvals: z.array(ExportedApproval),
  grants: z.array(ExportedGrant),
});
export type ExportBundle = z.infer<typeof ExportBundle>;

/**
 * The allowlist export: it picks the named fields and nothing else.
 * No key, no vault reference, no Live View link, no session cookie - those
 * have no branch here.
 */
export function exportTenant(input: {
  orgId: string;
  exportedAt: string;
  duties: Array<Record<string, unknown>>;
  tasks: Array<Record<string, unknown>>;
  corrections: Array<Record<string, unknown>>;
  approvals: Array<{ approvalId: string; taskId: string; revision: number; revisionHash: string }>;
  grants: Array<{ grantId: string; dutyId: string; cls: string; templateHash: string }>;
}): ExportBundle {
  return ExportBundle.parse({
    schemaVersion: 1,
    orgId: input.orgId,
    exportedAt: input.exportedAt,
    duties: input.duties,
    tasks: input.tasks,
    corrections: input.corrections,
    approvals: input.approvals.map((a) => ({ ...a, voided: true })),
    grants: input.grants.map((g) => ({ ...g, active: false })),
  });
}

/** Any key value in the export is a failure - checked with canaries, not hopes. */
export function assertNoSecrets(bundle: ExportBundle, canaries: readonly string[]): string[] {
  const text = JSON.stringify(bundle);
  return canaries.filter((c) => c.length > 0 && text.includes(c));
}

export interface RestoreResult {
  readonly duties: Array<{ dutyId: string; status: "inactive" }>;
  readonly grants: Array<{ grantId: string; active: boolean }>;
  readonly approvalsRestored: 0;
}

/**
 * Restore into a tenant: everything comes back inactive and void. The duty
 * needs the owner's verified yes; each grant needs its own fresh
 * confirmation, separately; approvals are never restored.
 */
export function restoreTenant(input: {
  bundle: ExportBundle;
  targetOrgId: string;
  by: { role: "owner" | "accountant" | "viewer"; verified: boolean };
  grantConfirmations: Record<string, boolean>;
}): RestoreResult {
  if (input.by.role !== "owner" || !input.by.verified) {
    throw new Error("only the owner's verified identity restores");
  }
  return {
    duties: input.bundle.duties.map((d) => ({ dutyId: String(d.dutyId ?? ""), status: "inactive" })),
    grants: input.bundle.grants.map((g) => ({
      grantId: g.grantId,
      active: input.grantConfirmations[g.grantId] === true,
    })),
    approvalsRestored: 0,
  };
}
