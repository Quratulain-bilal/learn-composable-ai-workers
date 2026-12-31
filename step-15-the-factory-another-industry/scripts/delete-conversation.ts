/**
 * Delete one customer conversation from every store we own, with a lineage
 * record. Append-only history is kept: personal content is erased in place
 * and an erasure record is appended.
 *
 *   node --experimental-strip-types scripts/delete-conversation.ts [companyId] [conversationId]
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { MemoryCaseFile } from "../src/ssor/case-file.ts";
import { MemoryDraftStore, draftStoreKey } from "../src/screens/draft.ts";
import { PhoneLinkStore } from "../src/channels/whatsapp.ts";
import { deleteCustomerData, type ReceiptStore } from "../src/deletion.ts";

class MemoryReceipts implements ReceiptStore {
  readonly keys = new Map<string, string>();
  async deleteForCompany(companyId: string): Promise<number> {
    let n = 0;
    for (const k of [...this.keys.keys()]) if (k.startsWith(`org:${companyId}/`)) { this.keys.delete(k); n += 1; }
    return n;
  }
  async countForCompany(companyId: string): Promise<number> {
    return [...this.keys.keys()].filter((k) => k.startsWith(`org:${companyId}/`)).length;
  }
}

class MemoryPlaceholders {
  readonly rows = new Map<string, string>();
  async deleteForCompany(companyId: string): Promise<number> {
    let n = 0;
    for (const k of [...this.rows.keys()]) if (k.startsWith(companyId + " ")) { this.rows.delete(k); n += 1; }
    return n;
  }
  async countForCompany(companyId: string): Promise<number> {
    return [...this.rows.keys()].filter((k) => k.startsWith(companyId + " ")).length;
  }
}

const companyId = process.argv[2] ?? "co-demo-shop";
const conversationId = process.argv[3] ?? "conv-demo-1";
const caseFile = new MemoryCaseFile();
caseFile.ensureMatter({ matterId: `m-${companyId}`, companyId, period: "2026-12", goal: "close" });
for (const [conv, text] of [["conv-demo-1", "owner paid rent (demo)"], ["conv-demo-2", "owner bought stock (demo)"]]) {
  caseFile.recordEpisode({
    matterId: `m-${companyId}`,
    episode: text,
    origin: "reported",
    at: "2026-12-01T00:00:00Z",
    validFrom: "2026-12-01T00:00:00Z",
    sourceRef: conv,
  });
}
const drafts = new MemoryDraftStore();
const draftKeys = [draftStoreKey(companyId, "u-demo")];
await drafts.put(draftKeys[0], { period: "2026-12", decisions: {}, updatedAt: "2026-12-01T00:00:00Z" });
const phoneLinks = new PhoneLinkStore();
const receipts = new MemoryReceipts();
const placeholders = new MemoryPlaceholders();
placeholders.rows.set(`${companyId} [PRIVATE_PERSON_1]`, "demo value");

const result = await deleteCustomerData(
  { caseFile, drafts, draftKeys, phoneLinks, receipts, placeholderMapping: placeholders },
  { companyId, conversationId, requestedBy: "demo-owner", at: new Date().toISOString() },
);

mkdirSync("../evidence/deletion", { recursive: true });
const out = `../evidence/deletion/delete-conversation-${Date.now()}.json`;
writeFileSync(out, JSON.stringify(result, null, 2));

console.log("store                          deleted  verified");
for (const l of result.lineage) {
  console.log(`${l.store.padEnd(30)} ${String(l.deleted).padEnd(8)} ${l.verified}`);
}
console.log(`erased record ids: ${result.erasedRecordIds.join(", ") || "(none)"}`);
console.log(`erasure records appended: ${result.erasureRecordIds.join(", ") || "(none)"}`);
console.log(`verified: ${result.verified}`);
console.log(`lineage written to ${out}`);

