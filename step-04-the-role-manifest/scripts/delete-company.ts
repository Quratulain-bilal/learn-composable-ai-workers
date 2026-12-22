/**
 * Delete one customer company from every store we own, with a lineage record.
 *
 *   node --experimental-strip-types scripts/delete-company.ts [companyId]
 *
 * Without a company id it runs a made-up demo company and prints the lineage
 * and the verification. In a real deployment the same core runs against the
 * Postgres/DO-backed stores.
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
const caseFile = new MemoryCaseFile();
caseFile.ensureMatter({ matterId: `m-${companyId}`, companyId, period: "2026-12", goal: "close" });
caseFile.recordEpisode({
  matterId: `m-${companyId}`,
  episode: "owner said: paid rent 5000 (demo text)",
  origin: "reported",
  at: "2026-12-01T00:00:00Z",
  validFrom: "2026-12-01T00:00:00Z",
  sourceRef: "conv-demo-1",
});
const drafts = new MemoryDraftStore();
const draftKeys = [draftStoreKey(companyId, "u-demo")];
await drafts.put(draftKeys[0], { period: "2026-12", decisions: {}, updatedAt: "2026-12-01T00:00:00Z" });
const phoneLinks = new PhoneLinkStore();
const code = phoneLinks.issueCode({ phoneE164: "+920000000001", companyId, userId: "u-demo", role: "owner" });
phoneLinks.confirmCode("+920000000001", code.code);
const receipts = new MemoryReceipts();
receipts.keys.set(`org:${companyId}/receipt-1.jpg`, "demo");
const placeholders = new MemoryPlaceholders();
placeholders.rows.set(`${companyId} [PRIVATE_PERSON_1]`, "demo value");

const result = await deleteCustomerData(
  { caseFile, drafts, draftKeys, phoneLinks, receipts, placeholderMapping: placeholders },
  { companyId, requestedBy: "demo-owner", at: new Date().toISOString() },
);

mkdirSync("../evidence/deletion", { recursive: true });
const out = `../evidence/deletion/delete-company-${Date.now()}.json`;
writeFileSync(out, JSON.stringify(result, null, 2));

console.log("store                          deleted  verified");
for (const l of result.lineage) {
  console.log(`${l.store.padEnd(30)} ${String(l.deleted).padEnd(8)} ${l.verified}`);
}
console.log(`erasure records appended: ${result.erasureRecordIds.join(", ") || "(none)"}`);
console.log(`verified: ${result.verified}`);
console.log("not deleted (honest limits):");
for (const n of result.notDeleted) console.log(`  - ${n.store}: ${n.why}`);
console.log(`lineage written to ${out}`);

