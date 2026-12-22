/**
 * Replies (step 10): an inbound reply attaches to a task only through a
 * structural link - In-Reply-To or References naming a message the worker
 * sent. An invoice number written inside the mail is untrusted text and never
 * attaches anything. No link at all: the reply is an unattached event Nadia
 * sees, and only she chooses a task for it.
 */

export interface SentMessage {
  readonly messageId: string;
  readonly orgId: string;
  readonly taskId: string;
}

export interface InboundReply {
  readonly messageId: string;
  readonly inReplyTo?: string;
  readonly references?: readonly string[];
  /** The tenant the mail arrived for (from the recipient address). */
  readonly orgId: string;
}

export type ReplyOutcome =
  | { readonly kind: "attach"; readonly taskId: string }
  | { readonly kind: "unattached"; readonly note: string }
  | { readonly kind: "not-an-event"; readonly reason: string };

export function classifyReply(reply: InboundReply, sent: readonly SentMessage[]): ReplyOutcome {
  const named = [reply.inReplyTo, ...(reply.references ?? [])].filter(
    (id): id is string => id !== undefined && id.trim().length > 0,
  );
  if (named.length === 0) {
    return {
      kind: "unattached",
      note: "ek reply aaya jo kisi task se nahi juda - Nadia khud choose karti hai",
    };
  }
  for (const id of named) {
    const match = sent.find((s) => s.messageId === id);
    if (!match) continue;
    if (match.orgId !== reply.orgId) {
      // The header names another company's message: that is a cross-company
      // claim, and it makes no event in this company.
      return { kind: "not-an-event", reason: "the header names another company's message" };
    }
    return { kind: "attach", taskId: match.taskId };
  }
  return {
    kind: "unattached",
    note: "ek reply aaya jo kisi task se nahi juda - Nadia khud choose karti hai",
  };
}
