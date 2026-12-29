/**
 * Customer keys (step 15): the database holds references, never values. Each
 * customer's key lives in the vault under its own company prefix and is
 * resolved only where it is used; the platform key is never a fallback for a
 * customer's BYOK (that would spend one customer's data at the platform's
 * provider). Rotation: the new key from the next request, the old one
 * revoked after a short grace. Revocation is immediate.
 */
import { SecretVault, WHERE_USED } from "../identity/vault.ts";

export type KeyError = "credential_revoked" | "no_key_for_company";

export class KeyRefused extends Error {
  constructor(readonly reason: KeyError) {
    // A fixed enum in the message: never the underlying value or request.
    super(reason);
  }
}

interface KeyState {
  currentRef: string;
  previousRef?: string;
  previousRevokeAt?: string;
  revoked: boolean;
}

export class CustomerKeyBook {
  private readonly rows = new Map<string, KeyState>();

  constructor(private readonly vault: SecretVault) {}

  private key(orgId: string, service: string): string {
    return `${orgId}\u0000${service}`;
  }

  /** Only a reference is kept here - what Neon would hold. */
  register(input: { orgId: string; service: string; keyRef: string }): void {
    this.rows.set(this.key(input.orgId, input.service), { currentRef: input.keyRef, revoked: false });
  }

  /** The references this company has, by service: nothing secret in them. */
  refs(orgId: string): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [k, state] of this.rows) {
      const [rowOrg, service] = k.split("\u0000");
      if (rowOrg === orgId && service !== undefined) out[service] = state.currentRef;
    }
    return out;
  }

  /** Resolve at the place that uses it, from the authenticated company only. */
  resolve(input: { orgId: string; service: string; context: string }): string {
    const state = this.rows.get(this.key(input.orgId, input.service));
    if (!state) throw new KeyRefused("no_key_for_company");
    if (state.revoked) throw new KeyRefused("credential_revoked");
    return this.vault.resolve({
      orgId: input.orgId,
      service: state.currentRef,
      context: input.context === WHERE_USED ? WHERE_USED : "model-input",
    });
  }

  /** Rotation: the next request uses the new key; the old one lives a grace. */
  rotate(input: { orgId: string; service: string; newRef: string; now: string; graceMs: number }): void {
    const k = this.key(input.orgId, input.service);
    const state = this.rows.get(k);
    if (!state) throw new KeyRefused("no_key_for_company");
    this.rows.set(k, {
      currentRef: input.newRef,
      previousRef: state.currentRef,
      previousRevokeAt: new Date(Date.parse(input.now) + input.graceMs).toISOString(),
      revoked: false,
    });
  }

  /** After the grace, the old key is gone; a request keeps only the current. */
  revokePrevious(input: { orgId: string; service: string; now: string }): boolean {
    const k = this.key(input.orgId, input.service);
    const state = this.rows.get(k);
    if (!state?.previousRef || !state.previousRevokeAt) return false;
    if (Date.parse(input.now) < Date.parse(state.previousRevokeAt)) return false;
    this.rows.set(k, { currentRef: state.currentRef, revoked: false });
    return true;
  }

  /** Revocation is immediate: the next request is refused with the enum. */
  revoke(input: { orgId: string; service: string }): void {
    const k = this.key(input.orgId, input.service);
    const state = this.rows.get(k);
    if (state) this.rows.set(k, { ...state, revoked: true });
  }
}
