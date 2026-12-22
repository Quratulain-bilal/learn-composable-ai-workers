/**
 * Audit log (step 33).
 *
 * The governed door (DSoR, step 18) already audits every action on the books;
 * this log adds what the door does not see: sign-ins, role changes, approvals,
 * exports, deletions and administrator actions. Append-only, one company per
 * row, readable by that company's owner only.
 */

import type { Role } from "./tenant/index.js";

export type AuditAction =
  | "sign_in"
  | "sign_out"
  | "role_change"
  | "approval"
  | "export"
  | "deletion"
  | "admin";

export interface AuditEntry {
  id: string;
  companyId: string;
  actorId: string;
  action: AuditAction;
  detail: string;
  at: string;
}

export interface AuditInput {
  companyId: string;
  actorId: string;
  action: AuditAction;
  detail: string;
  at?: string;
}

/** Readers must be the owner of the same company. */
export interface AuditReader {
  companyId: string;
  role: Role;
}

export class MemoryAuditLog {
  private readonly rows: AuditEntry[] = [];
  private seq = 0;

  /** Append-only: there is no update or delete method on purpose. */
  append(input: AuditInput): AuditEntry {
    if (!input.companyId || !input.actorId) throw new Error("audit needs a company and an actor");
    this.seq += 1;
    const entry: AuditEntry = {
      id: `au-${this.seq}`,
      companyId: input.companyId,
      actorId: input.actorId,
      action: input.action,
      detail: input.detail,
      at: input.at ?? new Date().toISOString(),
    };
    this.rows.push(entry);
    return { ...entry };
  }

  /** The owner of one company reads its own entries; everyone else is refused. */
  list(companyId: string, reader: AuditReader): AuditEntry[] {
    if (reader.companyId !== companyId) throw new Error("cross-tenant refused");
    if (reader.role !== "owner") throw new Error("only the company's owner can read its audit log");
    return this.rows.filter((r) => r.companyId === companyId).map((r) => ({ ...r }));
  }

  count(companyId: string): number {
    return this.rows.filter((r) => r.companyId === companyId).length;
  }
}
