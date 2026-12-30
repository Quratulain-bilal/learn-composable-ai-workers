/**
 * Step 39: Skills over MCP (book 20.11-20.13).
 *
 * The server offers skills to the connected AI app through the standard
 * extension `io.modelcontextprotocol/skills`: `skills/list`, `skills/get`,
 * and ordinary `resources/read` on `skill://<name>/<path>` addresses, every
 * file checked against a manifest of SHA-256 fingerprints.
 *
 * Two kinds: a shared skill (our expert's method, everyone gets it) and a
 * per-company skill (that company's own settings, served only to it).
 * Versions are drafts until approved; approvals land in the audit log.
 */

import type { MemoryAuditLog } from "../audit-log.ts";
import type { Role } from "../tenant/index.ts";

export const SKILLS_EXTENSION_ID = "io.modelcontextprotocol/skills";

export interface SkillFile {
  path: string;
  content: string;
}

export interface SkillManifestEntry {
  path: string;
  size: number;
  sha256: string;
}

export type CacheScope = "public" | "private";

export interface SkillVersion {
  version: number;
  files: SkillFile[];
  status: "draft" | "approved";
  approvedBy?: string;
  approvedAt?: string;
}

export interface SkillListEntry {
  name: string;
  description: string;
  kind: "shared" | "company";
  version: number;
  manifest: SkillManifestEntry[];
  /** private for anything that depends on the caller (20.11). */
  cacheScope: CacheScope;
}

interface StoredSkill {
  name: string;
  description: string;
  kind: "shared" | "company";
  companyId?: string;
  versions: SkillVersion[];
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function manifestOf(files: SkillFile[]): Promise<SkillManifestEntry[]> {
  const out: SkillManifestEntry[] = [];
  for (const f of files) {
    out.push({
      path: f.path,
      size: new TextEncoder().encode(f.content).length,
      sha256: await sha256(f.content),
    });
  }
  return out;
}

function latestApproved(skill: StoredSkill): SkillVersion | undefined {
  return [...skill.versions].reverse().find((v) => v.status === "approved");
}

function nextVersion(skill: StoredSkill, files: SkillFile[]): SkillVersion {
  const last = skill.versions.at(-1);
  if (last && last.status === "draft") {
    last.files = files;
    return last;
  }
  const version: SkillVersion = {
    version: (last?.version ?? 0) + 1,
    files,
    status: "draft",
  };
  skill.versions.push(version);
  return version;
}

// ---------------------------------------------------------------------------
// Per-company skill, built from that company's settings
// ---------------------------------------------------------------------------

export interface CompanySkillSettings {
  companyId: string;
  chartOfAccounts: string[];
  approvalLimits: Array<{ currency: string; amount: string }>;
  ownerRules: string[];
}

export const COMPANY_SKILL_NAME = "ledger-desk-company-rules";

export function buildCompanySkill(settings: CompanySkillSettings): {
  name: string;
  description: string;
  files: SkillFile[];
} {
  const limits = settings.approvalLimits
    .map((l) => `${l.currency} ${l.amount}`)
    .join(", ");
  const skillMd = [
    "---",
    `name: ${COMPANY_SKILL_NAME}`,
    "description: This company's own bookkeeping rules - its chart of accounts, its approval limits and its owner's rules. Use when categorising this company's expenses, checking whether an expense needs approval, or answering a question about this company's books.",
    "---",
    "",
    "# This company's rules",
    "",
    "## Chart of accounts",
    ...settings.chartOfAccounts.map((a) => `- ${a}`),
    "",
    "## Approval limits",
    limits
      ? `An expense at or above ${limits} needs the reviewer's approval before it is posted.`
      : "No approval limit is set.",
    "",
    "## The owner's rules",
    ...(settings.ownerRules.length
      ? settings.ownerRules.map((r) => `- ${r}`)
      : ["- No extra rules yet."]),
    "",
    "_This file is generated from the company's settings; the server checks every request as the signed-in person._",
    "",
  ].join("\n");
  return {
    name: COMPANY_SKILL_NAME,
    description: "This company's chart of accounts, approval limits and owner rules.",
    files: [{ path: "SKILL.md", content: skillMd }],
  };
}

// ---------------------------------------------------------------------------
// The store
// ---------------------------------------------------------------------------

export class MemorySkillStore {
  private readonly shared = new Map<string, StoredSkill>();
  private readonly company = new Map<string, StoredSkill>();
  private readonly audit?: MemoryAuditLog;

  constructor(options: { audit?: MemoryAuditLog } = {}) {
    this.audit = options.audit;
  }

  putShared(name: string, description: string, files: SkillFile[]): SkillVersion {
    const skill =
      this.shared.get(name) ??
      ({
        name,
        description,
        kind: "shared",
        versions: [],
      } satisfies StoredSkill);
    this.shared.set(name, skill);
    skill.description = description;
    return nextVersion(skill, files);
  }

  /** The expert approves a shared version; recorded in the audit log. */
  async approveShared(name: string, version: number, expertId: string): Promise<void> {
    await this.approve(this.shared.get(name), version, expertId, "platform", "expert");
  }

  putCompanySkill(settings: CompanySkillSettings): SkillVersion {
    const built = buildCompanySkill(settings);
    const skill =
      this.company.get(settings.companyId) ??
      ({
        name: built.name,
        description: built.description,
        kind: "company",
        companyId: settings.companyId,
        versions: [],
      } satisfies StoredSkill);
    this.company.set(settings.companyId, skill);
    return nextVersion(skill, built.files);
  }

  /** The company's owner approves its own skill. */
  async approveCompany(companyId: string, version: number, ownerId: string): Promise<void> {
    await this.approve(this.company.get(companyId), version, ownerId, companyId, "owner");
  }

  private async approve(
    skill: StoredSkill | undefined,
    version: number,
    actorId: string,
    companyId: string,
    via: "expert" | "owner",
  ): Promise<void> {
    if (!skill) throw new Error("unknown skill");
    const v = skill.versions.find((x) => x.version === version);
    if (!v) throw new Error(`unknown version ${version}`);
    v.status = "approved";
    v.approvedBy = actorId;
    v.approvedAt = new Date().toISOString();
    const manifestHash = (await manifestOf(v.files))
      .map((m) => m.sha256)
      .join("")
      .slice(0, 16);
    this.audit?.append({
      companyId,
      actorId,
      action: "approval",
      detail: `${skill.name} v${version} approved by ${via}, manifest ${manifestHash}`,
    });
  }

  /** Approved versions only, always marked private (the list depends on the caller). */
  async listFor(companyId: string): Promise<SkillListEntry[]> {
    const out: SkillListEntry[] = [];
    const add = async (skill: StoredSkill | undefined) => {
      if (!skill) return;
      const v = latestApproved(skill);
      if (!v) return;
      out.push({
        name: skill.name,
        description: skill.description,
        kind: skill.kind,
        version: v.version,
        manifest: await manifestOf(v.files),
        cacheScope: "private",
      });
    };
    for (const s of this.shared.values()) await add(s);
    await add(this.company.get(companyId));
    return out;
  }

  /**
   * Read one file of one skill for this company. Shared skills are public to
   * cache; a company's own skill is private. Drafts are never served.
   */
  async readFile(
    companyId: string,
    uri: string,
  ): Promise<{ content: string; cacheScope: CacheScope } | null> {
    const m = /^skill:\/\/([^/]+)\/(.+)$/.exec(uri);
    if (!m) return null;
    const [, name, path] = m;
    if (!name || !path) return null;
    const shared = this.shared.get(name);
    const own = this.company.get(companyId);
    const skill =
      shared ??
      (own && own.name === name ? own : undefined);
    if (!skill) return null;
    const v = latestApproved(skill);
    const file = v?.files.find((f) => f.path === path);
    if (!file) return null;
    return {
      content: file.content,
      cacheScope: skill.kind === "shared" ? "public" : "private",
    };
  }
}

// ---------------------------------------------------------------------------
// Who may connect (the owner's decision, checked at sign-in)
// ---------------------------------------------------------------------------

export class ConnectionRulesStore {
  private readonly rules = new Map<string, Role[]>();

  set(companyId: string, allowedRoles: Role[]): void {
    this.rules.set(companyId, [...allowedRoles]);
  }

  get(companyId: string): Role[] | undefined {
    return this.rules.get(companyId);
  }
}

/**
 * Enforced at sign-in: a person outside the owner's rules is refused before
 * any skill or tool runs. No rule set = every member may connect.
 */
export function mayConnect(
  companyId: string,
  role: Role,
  rules: ConnectionRulesStore,
): boolean {
  const allowed = rules.get(companyId);
  if (!allowed) return true;
  return allowed.includes(role);
}
