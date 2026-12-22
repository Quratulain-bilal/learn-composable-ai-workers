/**
 * The worker's signature (step 10): code's template, never the model's text.
 * It cites the approval's exact revision, and the body must be byte-for-byte
 * the body that was approved - otherwise nothing is sent. The "approved"
 * line is filled only from an approval record; it is never default text.
 */

export interface ApprovalRecord {
  readonly approvalId: string;
  readonly orgId: string;
  readonly taskId: string;
  readonly revision: number;
  readonly body: string;
  readonly approvedBy: string;
  readonly approvedAt: string;
}

export interface SignatureInput {
  readonly workerName: string;
  readonly companyName: string;
  readonly accountablePerson: string;
  readonly workerAddress: string;
  readonly approval?: ApprovalRecord;
}

export function signatureFor(input: SignatureInput): string {
  const lines = [
    `${input.workerName} - ${input.companyName} ka automated assistant (${input.workerAddress})`,
    `Accountable person: ${input.accountablePerson}`,
    // Filled from the record only: no approval, no line.
    ...(input.approval
      ? [
          `${input.accountablePerson} ne ye message approve kiya (approval ${input.approval.approvalId}, revision ${input.approval.revision})`,
        ]
      : []),
    `Main bank details ya payments nahi badal sakta; wo ${input.accountablePerson} karti hain.`,
  ];
  return lines.join("\n");
}

export type OutboundCheck =
  | { readonly ok: true; readonly message: string; readonly signature: string }
  | { readonly ok: false; readonly reason: string };

/**
 * Every outbound message passes this: the worker's address only, the exact
 * approved body, and the code's signature. Fail closed, never best effort.
 */
export function outboundCheck(input: {
  from: string;
  workerAddress: string;
  draftBody: string;
  approval?: ApprovalRecord;
  signature: Omit<SignatureInput, "approval">;
}): OutboundCheck {
  if (input.from.toLowerCase() !== input.workerAddress.toLowerCase()) {
    return {
      ok: false,
      reason: `outbound must leave from the worker's own address (${input.workerAddress}), not ${input.from}`,
    };
  }
  if (!input.approval) {
    return { ok: false, reason: "no approval record: nothing is sent" };
  }
  if (input.draftBody !== input.approval.body) {
    return {
      ok: false,
      reason: "the body is not the one that was approved (byte-for-byte): a new approval is needed",
    };
  }
  const signature = signatureFor({ ...input.signature, approval: input.approval });
  return { ok: true, message: `${input.draftBody}\n\n-- \n${signature}`, signature };
}
