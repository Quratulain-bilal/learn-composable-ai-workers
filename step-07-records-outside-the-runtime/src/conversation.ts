/**
 * One Durable Object per conversation, named so state can never bleed
 * across companies or across conversations. The company always comes from
 * the verified caller (a fixed test company until step 20), never from
 * tool input, a document or the model.
 *
 * Name shape: `company:<companyId>:conversation:<conversationId>`
 */

export interface ConversationRef {
  companyId: string;
  conversationId: string;
}

const ID_SAFE = /^[A-Za-z0-9_-]+$/;

/**
 * Build the Durable Object name. Rejects anything that could escape the
 * name shape (colons, slashes, empty parts) so one company's id can never
 * collide with another's conversation id.
 */
export function conversationObjectName(ref: ConversationRef): string {
  const { companyId, conversationId } = ref;
  if (!companyId || !ID_SAFE.test(companyId)) {
    throw new Error("companyId must be non-empty and [A-Za-z0-9_-]+");
  }
  if (!conversationId || !ID_SAFE.test(conversationId)) {
    throw new Error("conversationId must be non-empty and [A-Za-z0-9_-]+");
  }
  return `company:${companyId}:conversation:${conversationId}`;
}

/** Parse a name back; returns null when the shape is wrong. */
export function parseConversationObjectName(
  name: string,
): ConversationRef | null {
  const m = /^company:([A-Za-z0-9_-]+):conversation:([A-Za-z0-9_-]+)$/.exec(name);
  if (!m) return null;
  return { companyId: m[1] as string, conversationId: m[2] as string };
}

/**
 * Resolve the DO stub for one conversation. Until step 20 the company is
 * fixed; the conversation id still isolates every thread.
 */
export function conversationStub(
  ns: DurableObjectNamespace,
  ref: ConversationRef,
): DurableObjectStub {
  return ns.get(ns.idFromName(conversationObjectName(ref)));
}
