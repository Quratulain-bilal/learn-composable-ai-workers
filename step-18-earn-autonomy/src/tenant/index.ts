import type { Role } from "../dsor/port";

/**
 * Tenant module (step 20): the ONE place that works out who is calling and
 * for which company. The company comes from the signed-in session (or an
 * assignment the server made) â€” never from a tool argument, body, header,
 * document or the model. Membership is re-checked on every resolve.
 */

export type { Role };

export interface Session {
  userId: string;
  /** Set by Better Auth after sign-in + org selection. Never from request input. */
  activeCompanyId?: string;
}

export interface Membership {
  companyId: string;
  userId: string;
  role: Role;
  active: boolean;
}

export interface MembershipStore {
  get(companyId: string, userId: string): Promise<Membership | null>;
  listForUser(userId: string): Promise<Membership[]>;
}

/** In-memory store for tests and local until Neon tables land. */
export class MemoryMembershipStore implements MembershipStore {
  private readonly rows = new Map<string, Membership>();

  add(companyId: string, userId: string, role: Role): void {
    this.rows.set(key(companyId, userId), {
      companyId,
      userId,
      role,
      active: true,
    });
  }

  remove(companyId: string, userId: string): void {
    const row = this.rows.get(key(companyId, userId));
    if (row) row.active = false;
  }

  async get(companyId: string, userId: string): Promise<Membership | null> {
    const row = this.rows.get(key(companyId, userId));
    if (!row || !row.active) return null;
    return { ...row };
  }

  async listForUser(userId: string): Promise<Membership[]> {
    return [...this.rows.values()]
      .filter((r) => r.userId === userId && r.active)
      .map((r) => ({ ...r }));
  }
}

function key(companyId: string, userId: string): string {
  return companyId + " " + userId;
}

/**
 * Resolve the caller's tenant from the session alone, re-checking membership
 * in the store (database). Returns null when the caller may not act.
 * No route, tool or prompt passes a company ID into this function.
 */
export async function resolveTenant(
  session: Session,
  memberships: MembershipStore
): Promise<{ companyId: string; userId: string; role: Role } | null> {
  if (!session.userId) return null;
  const companyId = session.activeCompanyId;
  if (!companyId) return null;
  const membership = await memberships.get(companyId, session.userId);
  if (!membership) return null;
  return {
    companyId: membership.companyId,
    userId: membership.userId,
    role: membership.role,
  };
}

// ---------------------------------------------------------------------------
// Role contract: which role may do what â€” checked in code, never by the model.
// ---------------------------------------------------------------------------

export const ROLE_CAN: Record<Role, ReadonlySet<string>> = {
  viewer: new Set([
    "list_transactions",
    "list_accounts",
    "ask_books",
    "suggest_category",
    "read_case",
    "get_close_status",
    "get_job_status",
    "list_open_questions",
    "list_exceptions",
    "review_open_questions",
    "save_review_draft",
    "search_documents",
    "show_dashboard",
    "recall_memory",
    "read_supplier_statement",
    "read_computer_file",
  ]),
  reviewer: new Set([
    "list_transactions",
    "list_accounts",
    "ask_books",
    "suggest_category",
    "read_case",
    "get_close_status",
    "get_job_status",
    "list_open_questions",
    "list_exceptions",
    "review_open_questions",
    "save_review_draft",
    "search_documents",
    "show_dashboard",
    "recall_memory",
    "record_expense",
    "record_sale",
    "record_udhaar_payment",
    "record_opening_cash",
    "attach_document",
    "request_approval",
    "post_entries",
    "import_bank_statement",
    "answer_question",
    "approve_close",
    "approve",
    "start_close",
    "submit_review",
    "read_supplier_statement",
    "submit_remittance_advice",
    "start_computer",
    "run_computer_job",
    "read_computer_file",
    "write_computer_file",
    "save_computer_files",
    "stop_computer",
  ]),
  owner: new Set([
    "list_transactions",
    "list_accounts",
    "ask_books",
    "suggest_category",
    "read_case",
    "get_close_status",
    "get_job_status",
    "list_open_questions",
    "list_exceptions",
    "review_open_questions",
    "save_review_draft",
    "search_documents",
    "show_dashboard",
    "recall_memory",
    "record_expense",
    "record_sale",
    "record_udhaar_payment",
    "record_opening_cash",
    "attach_document",
    "request_approval",
    "post_entries",
    "import_bank_statement",
    "answer_question",
    "approve_close",
    "approve",
    "start_close",
    "submit_review",
    "invite_member",
    "change_settings",
    "link_phone",
    "halt_process",
    "read_supplier_statement",
    "submit_remittance_advice",
    "start_computer",
    "run_computer_job",
    "read_computer_file",
    "write_computer_file",
    "save_computer_files",
    "stop_computer",
  ]),
};

export class RoleDenied extends Error {
  constructor(public readonly role: Role, public readonly action: string) {
    super("permission_denied: role " + role + " cannot " + action);
    this.name = "RoleDenied";
  }
}

/** Throw unless the role may perform the action (single source of truth). */
export function assertRole(role: Role, action: string): void {
  const allowed = ROLE_CAN[role];
  // SEC-11: unknown role fails closed â€” never assume owner.
  if (!allowed || !allowed.has(action)) {
    throw new RoleDenied(role, action);
  }
}

export function can(role: Role, action: string): boolean {
  const allowed = ROLE_CAN[role];
  return Boolean(allowed && allowed.has(action));
}

/**
 * Refuse a context that claims a company other than the one the session
 * resolved. Returns null if forged; the real context otherwise.
 */
export function stripForeignCompany(
  candidate: { companyId: string },
  resolved: { companyId: string }
): { companyId: string } | null {
  if (candidate.companyId !== resolved.companyId) return null;
  return { companyId: resolved.companyId };
}
