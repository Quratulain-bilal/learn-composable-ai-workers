/**
 * The worker's address (step 10): one address per company, and the tenant
 * comes from the recipient address alone - a lookup table, never a claim in
 * the sender or the body. Aliases and plus-addresses reach the company, never
 * a duty; the duty comes from the event, as in step 6's dedupe key.
 */

export interface CompanyAddress {
  readonly orgId: string;
  readonly address: string; // the worker's own address at this company
  readonly aliases: readonly string[];
}

export class AddressDirectory {
  private readonly byLocal = new Map<string, string>(); // normalized address -> orgId

  add(company: CompanyAddress): void {
    if (!company.orgId.startsWith("org:")) throw new Error("the tenant must be org:<id>");
    for (const raw of [company.address, ...company.aliases]) {
      const key = normalizeAddress(raw);
      const held = this.byLocal.get(key);
      if (held !== undefined && held !== company.orgId) {
        throw new Error(`${raw} already belongs to ${held}; one address, one company`);
      }
      this.byLocal.set(key, company.orgId);
    }
  }

  /**
   * Who the recipient is. A plus-address (`worker+fina@...`) is the same
   * mailbox: it resolves to the company. Anything else is nobody.
   */
  tenantForRecipient(recipient: string): string | null {
    const normalized = normalizeAddress(recipient);
    const plusless = normalized.replace(/\+[^@]*@/, "@");
    return this.byLocal.get(normalized) ?? this.byLocal.get(plusless) ?? null;
  }
}

/** Lowercase the address, drop a display name and surrounding whitespace. */
export function normalizeAddress(raw: string): string {
  const angle = /<([^>]+)>/.exec(raw);
  return (angle?.[1] ?? raw).trim().toLowerCase();
}
