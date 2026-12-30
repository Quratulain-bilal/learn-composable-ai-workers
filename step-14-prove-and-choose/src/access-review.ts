/**
 * Access reviews (step 33): a monthly report per company of who has which
 * role, sent to its owner to confirm.
 */

import type { Role } from "./tenant/index.js";

export interface Member {
  userId: string;
  companyId: string;
  role: Role;
}

export interface AccessReview {
  companyId: string;
  month: string;
  sentTo: string;
  rows: Array<{ userId: string; role: Role }>;
}

export class AccessReviewSender {
  readonly sent: AccessReview[] = [];

  send(review: AccessReview): void {
    this.sent.push(review);
  }
}

const ROLE_ORDER: Role[] = ["owner", "reviewer", "viewer"];

/** Build one company's review. Other companies' members never appear. */
export function buildAccessReview(
  companyId: string,
  month: string,
  members: Member[],
  ownerId: string,
): AccessReview {
  if (!/^\d{4}-\d{2}$/.test(month)) throw new Error("month must be YYYY-MM");
  const rows = members
    .filter((m) => m.companyId === companyId)
    .map((m) => ({ userId: m.userId, role: m.role }))
    .sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) || a.userId.localeCompare(b.userId));
  return { companyId, month, sentTo: ownerId, rows };
}
