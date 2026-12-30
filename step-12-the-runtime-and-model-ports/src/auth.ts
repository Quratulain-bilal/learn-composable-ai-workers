import { betterAuth } from "better-auth";
import { memoryAdapter } from "@better-auth/memory-adapter";
import { organization } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import { sso } from "@better-auth/sso";
import { z } from "zod";
import type { Role } from "./dsor/port";

/**
 * Better Auth with the organization plugin (step 20): companies, members,
 * roles owner / reviewer / viewer, and invitations. Tables live in Neon in
 * production; this factory accepts any Better Auth DB adapter so tests run
 * on the memory adapter without a Neon branch.
 *
 * Secrets (BETTER_AUTH_SECRET) stay in .dev.vars — never in code or logs.
 */

export const ORG_ROLES = ["owner", "reviewer", "viewer"] as const;
export type OrgRole = (typeof ORG_ROLES)[number];

export function orgRoleToRole(orgRole: string): Role | null {
  if (orgRole === "owner" || orgRole === "reviewer" || orgRole === "viewer") {
    return orgRole;
  }
  return null;
}

/**
 * Organization plugin statements. Owner may invite and change settings;
 * reviewer may approve and record; viewer is read-only on org admin.
 * Product tools are still gated by ROLE_CAN in the tenant module.
 */
const orgAc = createAccessControl({
  organization: ["update", "delete"],
  member: ["create", "update", "delete"],
  invitation: ["create", "cancel"],
});

const ownerRole = orgAc.newRole({
  organization: ["update", "delete"],
  member: ["create", "update", "delete"],
  invitation: ["create", "cancel"],
});

const reviewerRole = orgAc.newRole({
  organization: [],
  member: [],
  invitation: ["create"],
});

const viewerRole = orgAc.newRole({
  organization: [],
  member: [],
  invitation: [],
});

export interface CreateAuthOptions {
  secret: string;
  /** Better Auth database adapter; defaults to in-memory (tests / local). */
  database?: ReturnType<typeof memoryAdapter>;
  baseURL?: string;
}

/** The empty table set Better Auth needs (email+password + organization). */
export function freshAuthDb() {
  return {
    user: [],
    session: [],
    account: [],
    verification: [],
    organization: [],
    member: [],
    invitation: [],
    ssoProvider: [],
  } as { [key: string]: unknown[] };
}

export function createAuth(options: CreateAuthOptions) {
  // The memory adapter stores what the caller's db object already holds, so
  // the tables Better Auth needs (email+password and the organization
  // plugin) start as empty arrays. Stand-in until they land in Neon.
  const database = options.database ?? memoryAdapter(freshAuthDb());

  return betterAuth({
    secret: options.secret,
    baseURL: options.baseURL ?? "http://localhost:8787",
    database,
    emailAndPassword: {
      enabled: true,
    },
    // The database adapter is the memory stand-in (until Better Auth tables
    // land in Neon), so a signed cookie cache keeps a session alive across
    // isolate recycles. Membership is still re-checked on every request by
    // `activeRole`, so a removed member is refused at once regardless.
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 7 * 24 * 60 * 60,
      },
    },
    plugins: [
      organization({
        roles: {
          owner: ownerRole,
          reviewer: reviewerRole,
          viewer: viewerRole,
        },
        invitationExpiresIn: 72 * 60 * 60,
        cancelPendingInvitationsOnMemberAdd: true,
      }),
      // Step 47: single sign-on per company (OIDC and SAML). A provider is
      // linked to one organization (its company) and can admit users only
      // there - the tenant wall is tested in test/auth/sso.test.ts.
      sso(),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

/**
 * Map a Better Auth session's active organization role to the tenant
 * module's Session. Returns null when the session has no user or no
 * active organization — the caller must refuse.
 */
export function sessionFromAuth(authSession: {
  user?: { id: string } | null;
  session?: { activeOrganizationId?: string | null } | null;
  activeOrganization?: { id: string } | null;
} | null): { userId: string; activeCompanyId?: string } | null {
  if (!authSession?.user?.id) return null;
  const companyId =
    authSession.activeOrganization?.id ??
    authSession.session?.activeOrganizationId ??
    undefined;
  return {
    userId: authSession.user.id,
    ...(companyId ? { activeCompanyId: companyId } : {}),
  };
}

/**
 * Re-check, on every request, that the signed-in person is an active member
 * of the company on their session, and return their role. Any error is a
 * refusal: an unknown user, a pending invitation and a removed member all
 * come back as null (step 24: fail closed).
 */
export async function activeRole(
  auth: Auth,
  headers: Headers,
  organizationId: string,
): Promise<Role | null> {
  try {
    const res = (await auth.api.getActiveMemberRole({
      headers,
      query: { organizationId },
    })) as { role?: unknown };
    const role = typeof res?.role === "string" ? orgRoleToRole(res.role) : null;
    return role;
  } catch {
    return null;
  }
}

/** One-time code request body for linking a phone number (WhatsApp). */
export const linkPhoneInput = z.object({
  phoneE164: z.string().regex(/^\+[1-9]\d{6,14}$/, "phone must be E.164"),
});

export type { Role };
