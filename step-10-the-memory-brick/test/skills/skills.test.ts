import { describe, expect, it } from "vitest";
import { MemoryAuditLog } from "../../src/audit-log.ts";
import {
  buildCompanySkill,
  ConnectionRulesStore,
  mayConnect,
  MemorySkillStore,
  type CompanySkillSettings,
} from "../../src/skills/index.ts";

const settingsA: CompanySkillSettings = {
  companyId: "co-a",
  chartOfAccounts: ["Cash", "Fuel - Van", "Sales"],
  approvalLimits: [{ currency: "PKR", amount: "10000" }],
  ownerRules: ["Fuel is always the van, never personal."],
};
const settingsB: CompanySkillSettings = {
  companyId: "co-b",
  chartOfAccounts: ["Cash", "Rent"],
  approvalLimits: [{ currency: "USD", amount: "50" }],
  ownerRules: ["Rent is paid on the 1st."],
};

const sharedFiles = [
  {
    path: "SKILL.md",
    content: "---\nname: ledger-desk-business-or-personal\ndescription: Business or personal?\n---\n# Method\nAsk the purpose.",
  },
  { path: "references/rules.md", content: "1. Purpose, not vendor." },
];

async function storeWithBoth() {
  const audit = new MemoryAuditLog();
  const store = new MemorySkillStore({ audit });
  store.putShared("ledger-desk-business-or-personal", "Business or personal?", sharedFiles);
  await store.approveShared("ledger-desk-business-or-personal", 1, "expert-1");
  store.putCompanySkill(settingsA);
  await store.approveCompany("co-a", 1, "u-owner-a");
  store.putCompanySkill(settingsB);
  await store.approveCompany("co-b", 1, "u-owner-b");
  return { store, audit };
}

describe("skills over MCP", () => {
  it("never lists or serves company A's skill to company B, whatever the request says", async () => {
    const { store } = await storeWithBoth();
    const listB = await store.listFor("co-b");
    const bText = JSON.stringify(listB);
    expect(bText).not.toContain("Fuel - Van");
    expect(bText).not.toContain("never personal");
    expect(bText).toContain("ledger-desk-company-rules");

    // B asks for A's file address: gets B's own file, never A's content.
    const read = await store.readFile(
      "co-b",
      "skill://ledger-desk-company-rules/SKILL.md",
    );
    expect(read?.content).not.toContain("Fuel - Van");
    expect(read?.content).toContain("Rent is paid on the 1st.");

    // A's own view still has A's rules.
    const readA = await store.readFile(
      "co-a",
      "skill://ledger-desk-company-rules/SKILL.md",
    );
    expect(readA?.content).toContain("Fuel - Van");
  });

  it("marks every caller-dependent list or read private, shared reads public", async () => {
    const { store } = await storeWithBoth();
    const list = await store.listFor("co-a");
    for (const entry of list) expect(entry.cacheScope).toBe("private");
    const companyRead = await store.readFile(
      "co-a",
      "skill://ledger-desk-company-rules/SKILL.md",
    );
    expect(companyRead?.cacheScope).toBe("private");
    const sharedRead = await store.readFile(
      "co-a",
      "skill://ledger-desk-business-or-personal/references/rules.md",
    );
    expect(sharedRead?.cacheScope).toBe("public");
  });

  it("never serves a draft version", async () => {
    const { store } = await storeWithBoth();
    store.putShared("ledger-desk-business-or-personal", "Business or personal?", [
      ...sharedFiles,
      { path: "references/new.md", content: "A new draft rule." },
    ]);
    const before = await store.listFor("co-a");
    const shared = before.find((s) => s.name === "ledger-desk-business-or-personal");
    expect(shared?.version).toBe(1);
    expect(JSON.stringify(before)).not.toContain("A new draft rule.");
    const draftRead = await store.readFile(
      "co-a",
      "skill://ledger-desk-business-or-personal/references/new.md",
    );
    expect(draftRead).toBeNull();
  });

  it("records approvals in the audit log with the version and manifest hash", async () => {
    const { store, audit } = await storeWithBoth();
    store.putCompanySkill({ ...settingsA, ownerRules: ["New rule."] });
    await store.approveCompany("co-a", 2, "u-owner-a");
    const rows = audit.list("co-a", { companyId: "co-a", role: "owner" });
    const approval = rows.filter((r) => r.action === "approval").at(-1);
    expect(approval?.detail).toContain("ledger-desk-company-rules");
    expect(approval?.detail).toContain("v2");
    expect(approval?.actorId).toBe("u-owner-a");
  });

  it("refuses at sign-in a person the owner has not allowed", () => {
    const rules = new ConnectionRulesStore();
    // No rule yet: everyone with a membership may connect.
    expect(mayConnect("co-a", "viewer", rules)).toBe(true);
    rules.set("co-a", ["owner", "reviewer"]);
    expect(mayConnect("co-a", "viewer", rules)).toBe(false);
    expect(mayConnect("co-a", "reviewer", rules)).toBe(true);
    // Another company's rules do not leak over.
    expect(mayConnect("co-b", "viewer", rules)).toBe(true);
  });

  it("builds the company skill only from that company's settings", () => {
    const skill = buildCompanySkill(settingsA);
    expect(skill.name).toBe("ledger-desk-company-rules");
    const all = skill.files.map((f) => f.content).join("\n");
    expect(all).toContain("Fuel - Van");
    expect(all).toContain("PKR 10000");
    expect(all).not.toContain("Rent is paid");
  });
});
