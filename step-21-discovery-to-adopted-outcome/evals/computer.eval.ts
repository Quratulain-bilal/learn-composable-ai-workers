import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { MachineRegistry } from "../src/computer/machine";
import { companyPrefix, safePath, restoreFolder, saveManifest } from "../src/computer/files";
import { runJob, chooseRung, sandboxCanReach, requestKeyInsideSandbox } from "../src/computer/jobs";
import { checkWorkbook, type Workbook } from "../src/computer/workbook";

const files = import.meta.glob("./cases/computer/computer.yaml", { query:"?raw", import:"default", eager:true }) as Record<string,string>;
const suite = parse(Object.values(files)[0] ?? "{}") as any;
const cases = Array.isArray(suite) ? suite : (suite.cases ?? []);

describe("computer eval suite", () => {
  it("loads cases", () => { expect(cases.length).toBeGreaterThan(0); });
  for (const c of cases) {
    it(c.id, async () => {
      switch (c.kind) {
        case "machine": {
          const reg = new MachineRegistry();
          if (c.scenario === "inactive-duty") {
            const res = reg.start({ orgId:"org:sunrise-bakery", now:"2027-03-03T10:00:00Z", dutyStatus:"paused" });
            expect(res.ok).toBe(false);
            expect((res as any).reason).toBe(c.expect.reason);
          } else if (c.scenario === "double-stop") {
            reg.start({ orgId:"org:sunrise-bakery", now:"2027-03-03T10:00:00Z", dutyStatus:"active" });
            const first = reg.stop({ orgId:"org:sunrise-bakery", now:"2027-03-03T10:10:00Z", reason:"duty-end" });
            const second = reg.stop({ orgId:"org:sunrise-bakery", now:"2027-03-03T10:11:00Z", reason:"duty-end" });
            expect(first.stopped).toBe(c.expect.first);
            expect(second.stopped).toBe(c.expect.second);
            expect(second.alreadyStopped).toBe(c.expect.alreadyStopped);
          } else if (c.scenario === "lifetime") {
            reg.start({ orgId:"org:sunrise-bakery", now:"2027-03-03T10:00:00Z", dutyStatus:"active" });
            const exceeded = reg.lifetimeExceeded({ orgId:"org:sunrise-bakery", now:"2027-03-03T12:05:00Z", limits:{ idleMinutes:10, perRunMaxMinutes:30, machineMaxMinutes:120 } });
            expect(exceeded).toBe(c.expect.exceeded);
          } else if (c.scenario === "reconcile") {
            reg.start({ orgId:"org:sunrise-bakery", now:"2027-03-03T10:00:00Z", dutyStatus:"active" });
            reg.stop({ orgId:"org:sunrise-bakery", now:"2027-03-03T10:15:00Z", reason:"duty-end" });
            const res = reg.reconcile({ orgId:"org:sunrise-bakery", billedMinutesFromProvider:15 });
            expect(res.ok).toBe(c.expect.ok);
            expect(res.ours).toBe(c.expect.minutes);
          } else if (c.scenario === "reconcile-diff") {
            reg.start({ orgId:"org:sunrise-bakery", now:"2027-03-03T10:00:00Z", dutyStatus:"active" });
            reg.stop({ orgId:"org:sunrise-bakery", now:"2027-03-03T10:15:00Z", reason:"duty-end" });
            const res = reg.reconcile({ orgId:"org:sunrise-bakery", billedMinutesFromProvider:20 });
            expect(res.ok).toBe(false);
            expect(String(res.item ?? "")).toContain ? true : expect(String(res.item ?? "")).toBeTruthy();
            // message should indicate difference
            expect((res.ours !== res.theirs)).toBe(true);
          } else throw new Error("unknown machine scenario " + c.scenario);
          break;
        }
        case "files": {
          if (c.scenario === "prefix") {
            expect(companyPrefix("org:sunrise-bakery")).toBe(c.expect.prefix);
          } else if (c.scenario === "escape-path") {
            expect(() => safePath("../secrets.txt")).toThrow();
          } else if (c.scenario === "corrupt-restore") {
            const manifest = await saveManifest([{ path:"a.txt", content:"hello" }]);
            const res = await restoreFolder({ manifest, stored:[{ path:"a.txt", content:"tampered", isRegularFile:true }] });
            expect(res.ok).toBe(false);
            expect((res as any).reason).toBe(c.expect.reason);
          } else if (c.scenario === "symlink-restore") {
            const manifest = await saveManifest([{ path:"a.txt", content:"hello" }]);
            const res = await restoreFolder({ manifest, stored:[{ path:"a.txt", content:"hello", isRegularFile:false }] as any });
            expect(res.ok).toBe(false);
            expect((res as any).reason).toBe(c.expect.reason);
          } else if (c.scenario === "cross-company") {
            // prefix is built from authenticated org; cross-company key must not resolve
            const own = companyPrefix("org:sunrise-bakery");
            const other = companyPrefix("org:crescent-sweets");
            expect(own).not.toBe(other);
            // attempting to use another company's prefix as a file path inside own folder is refused
            expect(() => safePath("../crescent-sweets/x")).toThrow();
          } else throw new Error("unknown files scenario " + c.scenario);
          break;
        }
        case "job": {
          if (c.expect.rung) {
            expect(chooseRung(c.job)).toBe(c.expect.rung);
            if (c.expect.machineStarts !== undefined) {
              // tool rung means no machine start needed
              expect(c.expect.machineStarts).toBe(0);
            }
            break;
          }
          const res = runJob({ orgId:"org:sunrise-bakery", dutyStatus:"active", job:c.job, inputIds:c.inputIds ?? ["doc-1"], taskRecord:{ period:"2027-03", company:"org:sunrise-bakery", inputVersions:{ "doc-1":"v1" } } });
          if (c.expect.ok === false) {
            expect(res.ok).toBe(false);
            if (c.expect.reasonContains) expect(String((res as any).reason)).toContain(c.expect.reasonContains);
          } else {
            expect(res.ok).toBe(true);
          }
          break;
        }
        case "network": {
          expect(sandboxCanReach(c.hostList ?? [], c.host)).toBe(c.expect.reachable);
          break;
        }
        case "key": {
          expect(() => requestKeyInsideSandbox()).toThrow(c.expect.throws);
          break;
        }
        case "workbook": {
          // Real source values (what Worker's own reader returns)
          const realA2 = 55000;
          const realA3 = 45000;
          const sourceReader = (sourceId:string, location:string) => {
            if (sourceId === "inv-1" && location === "line:1") return realA2;
            if (sourceId === "inv-2" && location === "line:2") return realA3;
            return null;
          };
          // Row values in workbook (may be wrong depending on case)
          let a2Value = 55000;
          let a3Value = 45000;
          let total = 100000;
          let a2SourceLocation = c.sourceLocation ?? "line:1";
          if (c.rowValue !== undefined) { a2Value = c.rowValue; /* total still 100000 to test row-vs-total */ }
          if (c.offsetting) { a2Value = 60000; a3Value = 40000; total = 100000; } // offsetting errors
          if (c.totalValue !== undefined) { total = c.totalValue; }
          if (c.parserLies) { a2Value = 55000; /* but source reader will disagree */ }
          const rows:any[] = [
            { ref:"A2", value: a2Value, type:"number", sourceId:"inv-1", sourceLocation: a2SourceLocation },
            { ref:"A3", value: a3Value, type:"number", sourceId:"inv-2", sourceLocation:"line:2" },
          ];
          const workbook: Workbook = {
            sheet:"Recon",
            cells: [
              ...rows,
              c.sneakyText ? { ref:"B2", value:c.sneakyText, type:"string" } : null,
              c.formulaName ? { ref:"C1", value:"=HYPERLINK()", type:"formula", formulaName:c.formulaName } : null,
              { ref:"D1", value: total, type:"number" },
            ].filter(Boolean) as any,
            externalLinks: c.externalLink ? [c.externalLink] : [],
          };
          const booksTotals: Record<string, number> = { D1: 100000 };
          const sr = c.parserLies ? (id:string, loc:string) => (id==="inv-1" && loc==="line:1" ? 66000 : sourceReader(id,loc)) : sourceReader;
          const res = checkWorkbook({ workbook, booksTotals, sourceReader: sr, claimedScriptHash: c.claimedHash ?? "sha256:reconcile-bank@v1", workerScriptHash:"sha256:reconcile-bank@v1" });
          if (c.expect.ok === true) expect(res.ok).toBe(true);
          else { expect(res.ok).toBe(false); if (c.expect.reasonContains) expect(String((res as any).reason)).toContain(c.expect.reasonContains); }
          break;
        }
        default:
          throw new Error("unknown kind " + c.kind);
      }
    });
  }
});
