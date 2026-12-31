/**
 * Evidence storage for receipts: bytes go under the company's key so one
 * tenant can never read another's file. The DSoR door records the document
 * ID; this store holds the bytes (R2 in production, memory in tests).
 */

export interface PutResult {
  /** Storage key, always prefixed with the company. */
  storageKey: string;
  contentHash: string;
  bytes: number;
}

export interface EvidenceStore {
  put(
    companyId: string,
    contentHash: string,
    bytes: Uint8Array,
    contentType: string,
  ): Promise<PutResult>;
  /** Returns null when the key is outside the company or missing. */
  get(companyId: string, contentHash: string): Promise<Uint8Array | null>;
}

const ID_SAFE = /^[A-Za-z0-9_-]+$/;
const HASH_SAFE = /^[a-f0-9]{64}$/;

function storageKey(companyId: string, contentHash: string): string {
  if (!ID_SAFE.test(companyId)) throw new Error("companyId must be [A-Za-z0-9_-]+");
  if (!HASH_SAFE.test(contentHash)) throw new Error("contentHash must be a 64-char hex SHA-256");
  // Company first: a listing of the prefix is one company's receipts only.
  return `companies/${companyId}/receipts/${contentHash}`;
}

/** In-memory store for tests and the local worker; R2 replaces it later. */
export class MemoryEvidenceStore implements EvidenceStore {
  private readonly files = new Map<string, Uint8Array>();

  async put(
    companyId: string,
    contentHash: string,
    bytes: Uint8Array,
    _contentType: string,
  ): Promise<PutResult> {
    const key = storageKey(companyId, contentHash);
    this.files.set(key, bytes);
    return { storageKey: key, contentHash, bytes: bytes.byteLength };
  }

  async get(companyId: string, contentHash: string): Promise<Uint8Array | null> {
    const key = storageKey(companyId, contentHash);
    return this.files.get(key) ?? null;
  }
}

/**
 * R2-backed store. The bucket binding is injected so tests never need a
 * real bucket; the worker passes `env.RECEIPTS` once the binding exists.
 */
export interface R2BucketLike {
  put(key: string, value: ArrayBuffer | Uint8Array, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  get(key: string): Promise<{ arrayBuffer(): Promise<ArrayBuffer> } | null>;
}

export class R2EvidenceStore implements EvidenceStore {
  constructor(private readonly bucket: R2BucketLike) {}

  async put(
    companyId: string,
    contentHash: string,
    bytes: Uint8Array,
    contentType: string,
  ): Promise<PutResult> {
    const key = storageKey(companyId, contentHash);
    await this.bucket.put(key, bytes, { httpMetadata: { contentType } });
    return { storageKey: key, contentHash, bytes: bytes.byteLength };
  }

  async get(companyId: string, contentHash: string): Promise<Uint8Array | null> {
    const key = storageKey(companyId, contentHash);
    const obj = await this.bucket.get(key);
    if (!obj) return null;
    return new Uint8Array(await obj.arrayBuffer());
  }
}
