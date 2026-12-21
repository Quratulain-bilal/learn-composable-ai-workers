import type { SqlQuery } from "../dsor/adapters/native-neon";
import type { Membership, MembershipStore, Role } from "./index";

const ROLES: ReadonlySet<string> = new Set(["viewer", "reviewer", "owner"]);

/**
 * Membership in Neon (step 35): the load companies' rows live in the same
 * `memberships` table the door re-checks, so the tenant module and the door
 * read one store instead of two. A role outside the contract fails closed -
 * never treated as an owner.
 */
export class NeonMembershipStore implements MembershipStore {
  constructor(private readonly query: SqlQuery) {}

  async get(companyId: string, userId: string): Promise<Membership | null> {
    const rows = await this.query<{
      company_id: string;
      user_id: string;
      role: string;
    }>(
      `SELECT company_id, user_id, role FROM memberships
        WHERE company_id = $1 AND user_id = $2`,
      [companyId, userId],
    );
    return toMembership(rows[0]);
  }

  async listForUser(userId: string): Promise<Membership[]> {
    const rows = await this.query<{
      company_id: string;
      user_id: string;
      role: string;
    }>(
      `SELECT company_id, user_id, role FROM memberships
        WHERE user_id = $1 ORDER BY company_id`,
      [userId],
    );
    return rows
      .map(toMembership)
      .filter((m): m is Membership => m !== null);
  }
}

function toMembership(row: { company_id: string; user_id: string; role: string } | undefined): Membership | null {
  if (!row || !ROLES.has(row.role)) return null;
  return {
    companyId: row.company_id,
    userId: row.user_id,
    role: row.role as Role,
    active: true,
  };
}
