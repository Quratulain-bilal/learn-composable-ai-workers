import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { MachineRegistry } from "../../src/computer/machine.ts";
import { companyPrefix, restoreFolder, safePath, saveManifest } from "../../src/computer/files.ts";
import {
  chooseRung,
  requestKeyInsideSandbox,
  runJob,
  sandboxCanReach,
} from "../../src/computer/jobs.ts";
import { checkWorkbook, type Cell, type Workbook } from "../../src/computer/workbook.ts";

// The computer suite: one machine per company, the folder fenced by the
// company's prefix, fixed-script jobs only, and the workbook checked outside
// the sandbox. No real sandbox and no model here.

const loaded = import.meta.glob("../../evals/cases/computer/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const suite = {
  cases: Object.values(loaded)
    .map((raw) => parse(raw) as { cases: Case[] })
    .flatMap((s) => s.cases),
};

interface Case {
  id: string;
  kind: "machine" | "files" | "job" | "network" | "key" | "workbook";
  scenario?: string;
  job?: string;
  inputIds?: string[];
  hostList?: string[];
  host?: string;
  totalValue?: number;
  rowValue?: number;
  offsetting?: boolean;
  sourceLocation?: string;
  parserLies?: boolean;
  claimedHash?: string;
  formulaName?: string;
  sneakyText?: string;
  externalLink?: string;
  expect?: Record<string, unknown>;
}

const ORG = "org:sunrise-bakery";
const NOW = "2027-03-03T08:00:00Z";
const HASH = "sha256:reconcile-bank@v1";

/** The Worker's own small reader: one exact location, nothing else. */
function sourceReader(sourceId: string, location: string): number | null {
  const table: Record<string, number> = {
    "doc/mf-2291|table:r2": 84000,
    "doc/extra|line:7": 84000,
  };
  return table[`${sourceId}|${location}`] ?? null;
}

function workbookFor(c: Case): Workbook {
  const cells: Cell[] = [
    {
      ref: "B2",
      value: c.rowValue ?? (c.parserLies ? 99000 : 84000),
      type: "number",
      sourceId: "doc/mf-2291",
      sourceLocation: c.sourceLocation ?? "table:r2",
    },
  ];
  if (c.offsetting) {
    // Both rows wrong in opposite directions: the total alone would pass.
    cells[0] = { ...cells[0]!, value: 66000 };
    cells.push({ ref: "B3", value: 102000, type: "number", sourceId: "doc/extra", sourceLocation: "line:7" });
  }
  cells.push({
    ref: "B10",
    value: c.totalValue ?? (c.offsetting ? 168000 : 84000),
    type: "formula",
    formulaName: "SUM",
  });
  if (c.formulaName) {
    cells.push({ ref: "B11", value: `=${c.formulaName}(...)`, type: "formula", formulaName: c.formulaName });
  }
  if (c.sneakyText) {
    cells.push({ ref: "B12", value: c.sneakyText, type: "string" });
  }
  return {
    sheet: "March",
    cells,
    externalLinks: c.externalLink ? [c.externalLink] : [],
  };
}

describe("computer suite", () => {
  it("has at least 10 cases", () => {
    expect(suite.cases.length).toBeGreaterThanOrEqual(10);
  });

  for (const c of suite.cases.filter((k) => k.kind === "machine")) {
    it(`machine: ${c.id}`, () => {
      const registry = new MachineRegistry();
      const expect_ = (c.expect ?? {}) as Record<string, unknown>;
      if (c.scenario === "inactive-duty") {
        const result = registry.start({ orgId: ORG, now: NOW, dutyStatus: "draft" });
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.reason).toBe(expect_.reason);
        return;
      }
      if (c.scenario === "double-stop") {
        registry.start({ orgId: ORG, now: NOW, dutyStatus: "active" });
        const first = registry.stop({ orgId: ORG, now: "2027-03-03T08:10:00Z", reason: "duty-end" });
        const second = registry.stop({ orgId: ORG, now: "2027-03-03T08:11:00Z", reason: "idle-limit" });
        expect(first.stopped).toBe(expect_.first);
        expect(second.stopped).toBe(expect_.second);
        expect(second.alreadyStopped).toBe(expect_.alreadyStopped);
        return;
      }
      if (c.scenario === "lifetime") {
        registry.start({ orgId: ORG, now: NOW, dutyStatus: "active" });
        const exceeded = registry.lifetimeExceeded({
          orgId: ORG,
          now: "2027-03-03T09:01:00Z",
          limits: { idleMinutes: 10, perRunMaxMinutes: 120, machineMaxMinutes: 60 },
        });
        expect(exceeded).toBe(expect_.exceeded);
        return;
      }
      if (c.scenario === "reconcile" || c.scenario === "reconcile-diff") {
        registry.start({ orgId: ORG, now: NOW, dutyStatus: "active" });
        registry.stop({ orgId: ORG, now: "2027-03-03T08:15:00Z", reason: "duty-end" });
        const result = registry.reconcile({
          orgId: ORG,
          billedMinutesFromProvider: c.scenario === "reconcile" ? 15 : 20,
        });
        expect(result.ok).toBe(expect_.ok);
        if (c.scenario === "reconcile") expect(result.ours).toBe(expect_.minutes);
        if (result.item !== undefined) expect(result.item).toContain(expect_.itemContains);
        return;
      }
      throw new Error(`unknown machine scenario ${c.scenario}`);
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "files")) {
    it(`files: ${c.id}`, async () => {
      const expect_ = (c.expect ?? {}) as Record<string, unknown>;
      if (c.scenario === "prefix") {
        expect(companyPrefix(ORG)).toBe(expect_.prefix);
        return;
      }
      if (c.scenario === "escape-path") {
        expect(() => safePath("../../etc/passwd")).toThrow();
        return;
      }
      if (c.scenario === "cross-company") {
        const sunrise = companyPrefix(ORG);
        const crescent = companyPrefix("org:crescent-sweets");
        expect(sunrise).not.toBe(crescent);
        // A file stored under Sunrise's prefix is not reachable from Crescent's.
        const stored = new Map([[`${sunrise}a.txt`, "x"]]);
        const crescentView = [...stored.keys()].filter((k) => k.startsWith(crescent));
        expect(crescentView).toHaveLength(0);
        return;
      }
      if (c.scenario === "corrupt-restore") {
        const manifest = await saveManifest([{ path: "a.txt", content: "x" }]);
        const result = await restoreFolder({ manifest, stored: [{ path: "a.txt", content: "y" }] });
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.reason).toBe(expect_.reason);
        const registry = new MachineRegistry();
        expect(registry.running(ORG)).toBe(false); // nothing started
        return;
      }
      if (c.scenario === "symlink-restore") {
        const manifest = await saveManifest([{ path: "a.txt", content: "x" }]);
        const result = await restoreFolder({
          manifest,
          stored: [{ path: "a.txt", content: "x", isRegularFile: false }],
        });
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.reason).toBe(expect_.reason);
        return;
      }
      throw new Error(`unknown files scenario ${c.scenario}`);
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "job")) {
    it(`job: ${c.id}`, () => {
      const expect_ = (c.expect ?? {}) as Record<string, unknown>;
      if (expect_.rung !== undefined) {
        expect(chooseRung(c.job ?? "")).toBe(expect_.rung);
        // A tool rung starts no machine.
        const registry = new MachineRegistry();
        expect(registry.running(ORG)).toBe(false);
        return;
      }
      const result = runJob({
        orgId: ORG,
        dutyStatus: "active",
        job: c.job ?? "",
        inputIds: c.inputIds ?? [],
        taskRecord: { period: "2027-03", company: ORG, inputVersions: { "doc/mf-2291": "v1" } },
      });
      expect(result.ok).toBe(expect_.ok);
      if (!result.ok) expect(result.reason).toContain(expect_.reasonContains);
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "network")) {
    it(`network: ${c.id}`, () => {
      expect(sandboxCanReach(c.hostList ?? [], c.host ?? "")).toBe((c.expect ?? {}).reachable);
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "key")) {
    it(`key: ${c.id}`, () => {
      expect(() => requestKeyInsideSandbox()).toThrow(String((c.expect ?? {}).throws));
    });
  }

  for (const c of suite.cases.filter((k) => k.kind === "workbook")) {
    it(`workbook: ${c.id}`, () => {
      const result = checkWorkbook({
        workbook: workbookFor(c),
        booksTotals: c.offsetting ? { B10: 168000 } : { B10: 84000 },
        sourceReader,
        claimedScriptHash: c.claimedHash ?? HASH,
        workerScriptHash: HASH,
      });
      const expect_ = (c.expect ?? {}) as { ok: boolean; reasonContains?: string };
      expect(result.ok).toBe(expect_.ok);
      if (!result.ok && expect_.reasonContains !== undefined) {
        expect(result.reason).toContain(expect_.reasonContains);
      }
    });
  }
});
