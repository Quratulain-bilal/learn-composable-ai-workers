/**
 * The key vault (step 10): one key per company and service, referenced by
 * name, resolved only where it is used. A read from anywhere else - a model
 * input, a trace, a log, an error - fails; so does finding a key's value in
 * any such text.
 */

export function vaultKey(orgId: string, service: string): string {
  if (!orgId.startsWith("org:")) throw new Error("the tenant must be org:<id>");
  return `${orgId}/${service}`;
}

/** Where a key value may appear: the one place that uses it, and nowhere else. */
export const WHERE_USED = "where-used" as const;
export type Context = typeof WHERE_USED | "model-input" | "trace" | "log" | "error";

export class SecretVault {
  private readonly secrets: Map<string, string>;

  constructor(secrets: Record<string, string>) {
    this.secrets = new Map(Object.entries(secrets));
  }

  /** Names only - safe to show anywhere. */
  names(orgId: string): string[] {
    return [...this.secrets.keys()]
      .filter((k) => k.startsWith(`${orgId}/`))
      .map((k) => k.slice(orgId.length + 1));
  }

  /**
   * Resolve a key. `context` is checked: only the place that uses the key may
   * read it, so a call from a model input, trace or log fails by construction.
   */
  resolve(input: { orgId: string; service: string; context: Context }): string {
    if (input.context !== WHERE_USED) {
      throw new Error(`a key is never read into ${input.context}`);
    }
    const value = this.secrets.get(vaultKey(input.orgId, input.service));
    if (value === undefined) throw new Error(`no key for ${input.service} at this company`);
    return value;
  }
}

/** Any key's value in a text that is not where it is used is a leak. */
export function leakScan(text: string, secrets: readonly string[]): string[] {
  return secrets.filter((secret) => secret.length > 0 && text.includes(secret));
}
