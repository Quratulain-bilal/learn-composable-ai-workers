/**
 * Action keys (rail 4): every intended action has its own key, so the same
 * action can only happen once however many times its event is delivered.
 * A key is derived from identity and the action's own parameters - never
 * from model output.
 */

export type ActionKind = "notify" | "send" | "payment.run";

export interface ActionKeyInput {
  readonly orgId: string;
  readonly kind: ActionKind;
  /** What the action is about: a task, or the event scope for a per-event action. */
  readonly subject: string;
  readonly revision: number;
}

export function actionKeyFor(input: ActionKeyInput): string {
  return `ak:${input.orgId}:${input.kind}:${input.subject}:${input.revision}`;
}

export interface ActionKeyStore {
  /** Returns true the first time the key is claimed, false on a repeat. */
  claim(key: string, at: string): Promise<boolean>;
}

export class MemoryActionKeyStore implements ActionKeyStore {
  private readonly claimed = new Map<string, string>();

  async claim(key: string, at: string): Promise<boolean> {
    if (this.claimed.has(key)) return false;
    this.claimed.set(key, at);
    return true;
  }

  get size(): number {
    return this.claimed.size;
  }
}
