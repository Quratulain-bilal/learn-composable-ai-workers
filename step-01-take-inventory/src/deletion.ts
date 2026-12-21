/**
 * Deletion with proof (step 30).
 *
 * Deletes one customer's data from every store we own, writes a lineage
 * record of what happened where, verifies each store afterwards, and names
 * honestly what it could not delete.
 *
 * Append-only records (case files, the door's records) keep their history:
 * the personal content is erased in place, an ERASURE RECORD is appended,
 * and the matter's shape, decisions and IDs stay.
 */

import type { CaseFile } from "./ssor/case-file.js";
import type { PhoneLinkStore } from "./channels/whatsapp.js";
import type { ReviewDraft } from "./screens/draft.js";

export interface DeletableDraftStore {
  get(key: string): Promise<ReviewDraft | null>;
  delete(key: string): Promise<void>;
}

export interface ReceiptStore {
  deleteForCompany(companyId: string): Promise<number>;
  countForCompany(companyId: string): Promise<number>;
}

/** The placeholder mapping (step 31) is personal data, so deletion reaches it too. */
export interface DeletablePlaceholderMapping {
  deleteForCompany(companyId: string): Promise<number>;
  countForCompany(companyId: string): Promise<number>;
}

export interface DeletionRequest {
  companyId: string;
  requestedBy: string;
  /** When set, only this conversation's records are erased. */
  conversationId?: string;
  at: string;
}

export interface LineageEntry {
  store: string;
  key: string;
  action: string;
  deleted: number;
  verified: boolean;
  note?: string;
}

export interface DeletionResult {
  request: DeletionRequest;
  lineage: LineageEntry[];
  erasedRecordIds: string[];
  erasureRecordIds: string[];
  keptByLaw: string[];
  notDeleted: { store: string; why: string }[];
  verified: boolean;
}

export interface DeletionStores {
  caseFile: CaseFile;
  drafts: DeletableDraftStore;
  draftKeys: string[];
  phoneLinks: PhoneLinkStore;
  receipts: ReceiptStore;
  /** Present where the privacy module stores placeholder mappings. */
  placeholderMapping?: DeletablePlaceholderMapping;
}

const ERASED = "[erased]";

function isTarget(r: { companyId: string; sourceRef?: string }, request: DeletionRequest): boolean {
  if (r.companyId !== request.companyId) return false;
  if (request.conversationId) return r.sourceRef === request.conversationId;
  return true;
}

/**
 * Delete a company's data (or one conversation's records) everywhere we own,
 * with a lineage record and a verification of every store.
 */
export async function deleteCustomerData(
  stores: DeletionStores,
  request: DeletionRequest,
): Promise<DeletionResult> {
  const lineage: LineageEntry[] = [];
  const erasedRecordIds: string[] = [];
  const erasureRecordIds: string[] = [];
  const { caseFile, drafts, phoneLinks, receipts } = stores;

  // 1. Case file: erase personal content, keep the record's shape and id.
  const snapshot = caseFile.snapshot();
  const targets = snapshot.records.filter((r) => isTarget(r, request));
  const records = snapshot.records.map((r) => {
    if (!isTarget(r, request) || r.episode == null) return r;
    erasedRecordIds.push(r.recordId);
    return { ...r, episode: ERASED };
  });
  caseFile.hydrate({ ...snapshot, records });
  lineage.push({
    store: "case-file (SSoR)",
    key: request.conversationId ? `conversation:${request.conversationId}` : `company:${request.companyId}`,
    action: "erased personal content in place; history kept",
    deleted: erasedRecordIds.length,
    verified: false,
  });

  // Append an erasure record to each matter touched (never rewrite history).
  const matters = new Set(
    snapshot.records.filter((r) => isTarget(r, request)).map((r) => r.matterId),
  );
  for (const matterId of matters) {
    const rec = caseFile.recordClaim({
      matterId,
      scope: { companyId: request.companyId },
      claim: {
        field: "erasure",
        value: `erased ${erasedRecordIds.length} personal record(s) at ${request.at} on request of ${request.requestedBy}`,
      },
      origin: "reported",
      at: request.at,
      validFrom: request.at,
      decidedBy: request.requestedBy,
    });
    erasureRecordIds.push(rec.recordId);
  }
  const caseVerified = erasedRecordIds.every((id) => caseFile.getRecord(id)?.episode === ERASED);
  const caseEntry = lineage[0];
  if (caseEntry) caseEntry.verified = caseVerified;

  // 2. Review drafts (Durable Object keys org:<company>:user:<user>).
  let draftsDeleted = 0;
  for (const key of stores.draftKeys) {
    if (!key.startsWith(`org:${request.companyId}:`)) continue;
    if (await drafts.get(key)) {
      await drafts.delete(key);
      draftsDeleted += 1;
    }
  }
  const draftsVerified = (
    await Promise.all(stores.draftKeys.map(async (k) => (k.startsWith(`org:${request.companyId}:`) ? (await drafts.get(k)) === null : true)))
  ).every(Boolean);
  lineage.push({
    store: "review drafts (DO)",
    key: `org:${request.companyId}:user:*`,
    action: "deleted",
    deleted: draftsDeleted,
    verified: draftsVerified,
  });

  // 3. Phone links: unlink every number of the company.
  const links = phoneLinks.forCompany(request.companyId);
  for (const link of links) phoneLinks.unlink(link.phoneE164);
  lineage.push({
    store: "messaging phone links",
    key: `company:${request.companyId}`,
    action: "unlinked",
    deleted: links.length,
    verified: phoneLinks.forCompany(request.companyId).length === 0,
  });

  // 4. Receipt files under the company's own prefix.
  const receiptsDeleted = await receipts.deleteForCompany(request.companyId);
  lineage.push({
    store: "receipt files (org:<orgId> prefix)",
    key: `org:${request.companyId}/`,
    action: "deleted objects",
    deleted: receiptsDeleted,
    verified: (await receipts.countForCompany(request.companyId)) === 0,
  });

  // 5. The placeholder mapping (step 31): the real values behind masks.
  if (stores.placeholderMapping) {
    const mapping = stores.placeholderMapping;
    const mappingDeleted = await mapping.deleteForCompany(request.companyId);
    lineage.push({
      store: "placeholder mapping (privacy)",
      key: `company:${request.companyId}`,
      action: "deleted rows",
      deleted: mappingDeleted,
      verified: (await mapping.countForCompany(request.companyId)) === 0,
    });
  }

  return {
    request,
    lineage,
    erasedRecordIds,
    erasureRecordIds,
    keptByLaw: [
      "case-file matter and decision records, with their IDs (history kept; erasure record appended)",
      "the door's decision and intent records (kept by contract; personal content erased)",
      "invoice and ledger records a tax law requires (see docs/deletion.md)",
    ],
    notDeleted: [
      { store: "AI Gateway logs", why: "account-level retention; purge in the dashboard's log settings" },
      { store: "Worker observability logs", why: "platform log retention; we keep customer text out of logs" },
      { store: "model providers (Groq / Workers AI)", why: "their copies follow their own terms; we cannot delete them" },
      { store: "messaging platform (Meta / WhatsApp)", why: "it keeps copies of messages under its own terms" },
    ],
    verified: lineage.every((l) => l.verified),
  };
}

