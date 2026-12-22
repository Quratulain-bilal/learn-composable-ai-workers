/**
 * Public API keys: one company, one role, scoped. Only a hash is stored;
 * the secret is shown once. A revoked key is refused at once.
 */

export type ToolRole = "viewer" | "reviewer" | "owner";

export const ROLE_SCOPES: Record<ToolRole, string[]> = {
  viewer: ["read:transactions", "read:close"],
  reviewer: ["read:transactions", "read:close", "write:expenses", "write:close"],
  owner: [
    "read:transactions",
    "read:close",
    "write:expenses",
    "write:close",
    "admin:keys",
    "admin:webhooks",
  ],
};

export interface ApiKeyRecord {
  id: string;
  companyId: string;
  role: ToolRole;
  scopes: string[];
  /** The member who issued it; the key acts as this user with the key's role. */
  createdBy: string;
  /** SHA-256 hex of the secret. The secret itself is never stored. */
  hash: string;
  createdAt: string;
  revokedAt?: string;
}

const encoder = new TextEncoder();

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export class ApiKeyStore {
  private readonly byId = new Map<string, ApiKeyRecord>();
  private readonly idByHash = new Map<string, string>();

  /** Issue a key. The returned secret is shown once and never kept. */
  async issue(
    companyId: string,
    role: ToolRole,
    createdBy = "key-issuer",
  ): Promise<{ record: ApiKeyRecord; secret: string }> {
    const secret = `ld_${crypto.randomUUID().replace(/-/g, "")}`;
    const hash = await sha256Hex(secret);
    const id = `key-${this.byId.size + 1}`;
    const record: ApiKeyRecord = {
      id,
      companyId,
      role,
      scopes: [...ROLE_SCOPES[role]],
      createdBy,
      hash,
      createdAt: new Date().toISOString(),
    };
    this.byId.set(id, record);
    this.idByHash.set(hash, id);
    return { record, secret };
  }

  /** The record for a secret, or null when unknown or revoked. */
  async verify(secret: string): Promise<ApiKeyRecord | null> {
    const id = this.idByHash.get(await sha256Hex(secret));
    if (!id) return null;
    const record = this.byId.get(id)!;
    if (record.revokedAt) return null;
    return { ...record, scopes: [...record.scopes] };
  }

  revoke(id: string): void {
    const record = this.byId.get(id);
    if (record) record.revokedAt = new Date().toISOString();
  }

  /** Revoke only if the key belongs to this company. */
  revokeForCompany(id: string, companyId: string): boolean {
    const record = this.byId.get(id);
    if (!record || record.companyId !== companyId) return false;
    record.revokedAt = new Date().toISOString();
    return true;
  }

  hasScope(record: ApiKeyRecord, scope: string): boolean {
    return record.scopes.includes(scope);
  }

  /** Test helper: what is actually stored (must never contain a secret). */
  stored(): ApiKeyRecord[] {
    return [...this.byId.values()].map((r) => ({ ...r }));
  }
}
