import { describe, expect, it } from "vitest";
import { MemoryCaseFile } from "../src/ssor/case-file.js";
import { MemoryDraftStore, draftStoreKey } from "../src/screens/draft.js";
import { PhoneLinkStore } from "../src/channels/whatsapp.js";
import { deleteCustomerData, type ReceiptStore } from "../src/deletion.js";

class MemoryReceipts implements ReceiptStore {
  readonly keys = new Map<string, string>();
  async deleteForCompany(companyId: string): Promise<number> {
    let n = 0;
    for (const k of [...this.keys.keys()]) {
      if (k.startsWith(`org:${companyId}/`)) {
        this.keys.delete(k);
        n += 1;
      }
    }
    return n;
  }
  async countForCompany(companyId: string): Promise<number> {
    return [...this.keys.keys()].filter((k) => k.startsWith(`org:${companyId}/`)).length;
  }
}

function seed() {
  const caseFile = new MemoryCaseFile();
  caseFile.ensureMatter({ matterId: "m-a1", companyId: "co-a", period: "2026-12", goal: "close" });
  caseFile.ensureMatter({ matterId: "m-a2", companyId: "co-a", period: "2026-11", goal: "close" });
  caseFile.ensureMatter({ matterId: "m-b1", companyId: "co-b", period: "2026-12", goal: "close" });
  caseFile.recordEpisode({ matterId: "m-a1", episode: "owner paid rent 5000", origin: "reported", at: "2026-12-01T00:00:00Z", validFrom: "2026-12-01T00:00:00Z", sourceRef: "conv-1" });
  caseFile.recordEpisode({ matterId: "m-a1", episode: "owner bought stock", origin: "reported", at: "2026-12-02T00:00:00Z", validFrom: "2026-12-02T00:00:00Z", sourceRef: "conv-2" });
  caseFile.recordEpisode({ matterId: "m-b1", episode: "B private note", origin: "reported", at: "2026-12-02T00:00:00Z", validFrom: "2026-12-02T00:00:00Z" });
  const drafts = new MemoryDraftStore();
  const draftKeys = [draftStoreKey("co-a", "u1"), draftStoreKey("co-b", "u2")];
  const phoneLinks = new PhoneLinkStore();
  for (const [phone, companyId] of [["+920001", "co-a"], ["+920002", "co-b"]] as const) {
    const code = phoneLinks.issueCode({ phoneE164: phone, companyId, userId: "u1", role: "owner" });
    phoneLinks.confirmCode(phone, code.code);
  }
  const receipts = new MemoryReceipts();
  receipts.keys.set("org:co-a/r1.jpg", "a");
  receipts.keys.set("org:co-b/r1.jpg", "b");
  return { caseFile, drafts, draftKeys, phoneLinks, receipts };
}

describe("deletion with proof", () => {
  it("deletes a company everywhere we own, erases content, appends an erasure record, and verifies", async () => {
    const s = seed();
    const beforeA = s.caseFile.timeline("m-a1");
    const result = await deleteCustomerData(s, {
      companyId: "co-a",
      requestedBy: "owner-u1",
      at: "2026-12-09T00:00:00Z",
    });

    expect(result.verified).toBe(true);
    expect(result.lineage.every((l) => l.verified)).toBe(true);
    expect(result.erasedRecordIds).toHaveLength(2);

    // personal content erased, history kept: same record ids, matter still there
    const afterA = s.caseFile.timeline("m-a1");
    for (const id of result.erasedRecordIds) {
      expect(s.caseFile.getRecord(id)?.episode).toBe("[erased]");
      expect(afterA.some((r) => r.recordId === id)).toBe(true);
    }
    expect(s.caseFile.getMatter("m-a1")).not.toBeNull();
    expect(afterA.length).toBe(beforeA.length + 1); // + the appended erasure record
    expect(afterA.some((r) => r.claim?.field === "erasure")).toBe(true);

    // B untouched
    expect(s.caseFile.getMatter("m-b1")?.companyId).toBe("co-b");
    expect(s.caseFile.timeline("m-b1").some((r) => r.episode === "B private note")).toBe(true);

    // drafts, phone link and receipts
    expect(await s.drafts.get(draftStoreKey("co-a", "u1"))).toBeNull();
    expect(await s.drafts.get(draftStoreKey("co-b", "u2"))).toBeNull(); // never seeded; key lookup is safe
    expect(s.phoneLinks.get("+920001")).toBeNull();
    expect(s.phoneLinks.get("+920002")).not.toBeNull();
    expect(await s.receipts.countForCompany("co-a")).toBe(0);
    expect(await s.receipts.countForCompany("co-b")).toBe(1);

    // honest limits
    expect(result.notDeleted.length).toBeGreaterThanOrEqual(4);
    expect(result.keptByLaw.length).toBeGreaterThan(0);
  });

  it("deleting one conversation erases only its records, still appending an erasure record", async () => {
    const s = seed();
    const result = await deleteCustomerData(s, {
      companyId: "co-a",
      conversationId: "conv-1",
      requestedBy: "owner-u1",
      at: "2026-12-09T00:00:00Z",
    });
    expect(result.verified).toBe(true);
    expect(result.erasedRecordIds).toHaveLength(1);
    const rows = s.caseFile.timeline("m-a1", { companyId: "co-a" });
    expect(rows.some((r) => r.episode === "owner bought stock")).toBe(true);
    expect(rows.some((r) => r.episode === "[erased]")).toBe(true);
    expect(rows.some((r) => r.claim?.field === "erasure")).toBe(true);
  });
});
