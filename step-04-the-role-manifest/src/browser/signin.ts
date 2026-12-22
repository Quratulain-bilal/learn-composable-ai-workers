/**
 * The sign-in boundary (step 13): one function types the credential, taken
 * from the vault only where it is used. Its errors are a fixed enum - no
 * underlying message, no request dump, and never the page's text (a real
 * portal may echo the submitted fields on failure). What must not exist is
 * not scrubbed; there is no path that returns it.
 */
import { SecretVault, WHERE_USED } from "../identity/vault.ts";

export type SignInResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: "sign-in-failed" | "sign-in-unavailable" | "sign-in-expired" };

export class SignInBoundary {
  constructor(private readonly vault: SecretVault) {}

  /**
   * The portal is a typed port: code calls it, the model never does. On any
   * failure the page text is dropped here, not passed on.
   */
  attempt(input: {
    orgId: string;
    service: string;
    username: string;
    portal: (fields: { username: string; password: string }) => {
      ok: boolean;
      expired?: boolean;
      pageText?: string;
    };
  }): SignInResult {
    let password: string;
    try {
      password = this.vault.resolve({ orgId: input.orgId, service: input.service, context: WHERE_USED });
    } catch {
      return { ok: false, reason: "sign-in-unavailable" };
    }
    const result = input.portal({ username: input.username, password });
    // The page text - which may echo the password - is never returned.
    if (result.ok) return { ok: true };
    return { ok: false, reason: result.expired ? "sign-in-expired" : "sign-in-failed" };
  }
}
