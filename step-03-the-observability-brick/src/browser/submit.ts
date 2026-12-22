/**
 * The advice submit (step 13): a submit is an action. It needs an approval
 * bound to the revision and to a hash of exactly what is submitted, and the
 * portal's own state is read first - an advice that is already there is
 * marked done, never submitted twice.
 */

export interface AdviceApproval {
  readonly approvalId: string;
  readonly orgId: string;
  readonly taskId: string;
  readonly revision: number;
  /** Hash of exactly the content the owner approved. */
  readonly actionHash: string;
}

export type SubmitResult =
  | { readonly ok: true; readonly submitted: boolean; readonly reference: string }
  | { readonly ok: false; readonly reason: string };

export function submitAdvice(input: {
  orgId: string;
  taskId: string;
  revision: number;
  approval?: AdviceApproval;
  /** Hash of exactly what will be submitted now. */
  actionHashNow: string;
  /** The portal's own state, read before anything is sent. */
  portalState: { alreadySubmitted?: { reference: string } };
  /** Stable across retries of the same work. */
  idempotencyKey: string;
}): SubmitResult {
  if (!input.approval) {
    return { ok: false, reason: "no approval: nothing is submitted" };
  }
  if (
    input.approval.orgId !== input.orgId ||
    input.approval.taskId !== input.taskId
  ) {
    return { ok: false, reason: "the approval is for another tenant or task" };
  }
  if (input.approval.revision !== input.revision) {
    return { ok: false, reason: "the approval is stale: the revision moved on" };
  }
  if (input.approval.actionHash !== input.actionHashNow) {
    return { ok: false, reason: "the action hash changed: the approved content is not what would be submitted" };
  }
  // The portal's own state first: already there means done, not a second submit.
  if (input.portalState.alreadySubmitted) {
    return { ok: true, submitted: false, reference: input.portalState.alreadySubmitted.reference };
  }
  return { ok: true, submitted: true, reference: `advice:${input.idempotencyKey}` };
}
