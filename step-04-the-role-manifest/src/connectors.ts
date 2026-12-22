/**
 * Per-company connector credentials (step 30).
 *
 * A connector acts for ONE customer: the bank feed, mailbox or marketplace
 * connection of a single company. Credentials are stored per company and
 * resolved from the assignment's companyId - never from tool input, a
 * document or the model - so a worker for company A can never use B's
 * connection.
 */

export interface ConnectorCredential {
  companyId: string;
  connector: string;
  /** The customer's own secret. Never logged, never returned to the model. */
  secret: string;
  updatedAt: string;
}

export class ConnectorCredentialStore {
  private readonly rows = new Map<string, ConnectorCredential>();

  private key(companyId: string, connector: string): string {
    if (!companyId || !connector) throw new Error("connector needs a company and a name");
    return `${companyId}:${connector}`;
  }

  put(companyId: string, connector: string, secret: string, now = new Date().toISOString()): ConnectorCredential {
    const row: ConnectorCredential = { companyId, connector, secret, updatedAt: now };
    this.rows.set(this.key(companyId, connector), row);
    return { ...row };
  }

  /** Only this company's credential; null when it has not connected. */
  get(companyId: string, connector: string): ConnectorCredential | null {
    const row = this.rows.get(this.key(companyId, connector));
    return row ? { ...row } : null;
  }

  remove(companyId: string, connector: string): boolean {
    return this.rows.delete(this.key(companyId, connector));
  }

  listForCompany(companyId: string): ConnectorCredential[] {
    return [...this.rows.values()].filter((r) => r.companyId === companyId).map((r) => ({ ...r }));
  }
}
