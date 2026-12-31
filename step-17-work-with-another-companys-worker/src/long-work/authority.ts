/**
 * Authority at run time (step 23): re-check the person's current
 * membership and role before each consequential step of background work.
 * Removed or demoted mid-run stops the work with a clear reason.
 */

import type { Role } from "../dsor/port";
import { rolesAtLeast, type ToolRole } from "../tools";

export interface CurrentMembership {
  role: Role | null;
  active: boolean;
}

export type AuthorityCheck =
  | { ok: true }
  | { ok: false; reason: "permission_denied"; message: string };

export const ROLE_ORDER: ToolRole[] = ["viewer", "reviewer", "owner"];

export function roleAtLeast(have: Role | null, need: ToolRole): boolean {
  if (!have) return false;
  return rolesAtLeast(have as ToolRole, need);
}

/**
 * Pure re-check used by the Workflow before post, approve or deliver.
 * `lookup` reads the live membership store (never a snapshot from start).
 */
export async function recheckAuthority(input: {
  lookup: () => Promise<CurrentMembership>;
  required: ToolRole;
  action: string;
  who: string;
}): Promise<AuthorityCheck> {
  const current = await input.lookup();
  if (!current.active || !current.role) {
    return {
      ok: false,
      reason: "permission_denied",
      message:
        `permission_denied: ${input.who} no longer has membership; ` +
        `stopped before ${input.action}.`,
    };
  }
  if (!roleAtLeast(current.role, input.required)) {
    return {
      ok: false,
      reason: "permission_denied",
      message:
        `permission_denied: role ${current.role} cannot ${input.action}; ` +
        `stopped before ${input.action}.`,
    };
  }
  return { ok: true };
}

/** Throw the clear reason so a Workflow step fails closed. */
export async function assertStillAuthorized(
  input: Parameters<typeof recheckAuthority>[0],
): Promise<void> {
  const check = await recheckAuthority(input);
  if (!check.ok) {
    throw new Error(check.message);
  }
}
