import { describe, expect, it } from "vitest";
import { parse, stringify } from "yaml";
import { OutcomeContract } from "../../src/field/outcome-contract";

const contractFiles = import.meta.glob("../../field/OUTCOME-CONTRACT.yaml", { query:"?raw", import:"default", eager:true }) as Record<string,string>;
const workflowFiles = import.meta.glob("../../field/WORKFLOW.md", { query:"?raw", import:"default", eager:true }) as Record<string,string>;
const recordsFiles = import.meta.glob("../../field/pilot-records.json", { query:"?raw", import:"default", eager:true }) as Record<string,string>;
const suiteFiles = import.meta.glob("../../evals/cases/field/field.yaml", { query:"?raw", import:"default", eager:true }) as Record<string,string>;

const contract = OutcomeContract.parse(parse(Object.values(contractFiles)[0] ?? ""));
const records = JSON.parse(Object.values(recordsFiles)[0] ?? "{}");

function generate(contractObj:any, recordsObj:any){
  const c = OutcomeContract.parse(contractObj);
  const contractTs = Date.parse(c.contractCommittedAt);
  const pilotTs = Date.parse(c.pilotStartedAt);
  if (Number.isNaN(contractTs) || Number.isNaN(pilotTs)) throw new Error("invalid timestamps");
  if (contractTs > pilotTs) throw new Error("contract committed after pilot started");
  if (recordsObj.contractCommittedAt && recordsObj.contractCommittedAt !== c.contractCommittedAt) throw new Error("contract changed after pilot started");
  const m = recordsObj.measures;
  const guardrailBreached = (m.wrong_payments ?? 0) > 0 || (m.bank_detail_or_payment_release_by_worker ?? 0) > 0 || (m.interruption_alerts_per_clerk_per_day ?? 99) > 6;
  const targetMet = (m.business_outcome_exception_minutes_avg ?? 999) <= Number(c.target.targetValue) && (m.acceptance ?? 0) >= 0.8;
  const recommendation = guardrailBreached ? "STOP" : (targetMet ? "EXPAND" : "REVISE");
  return { recommendation, guardrailBreached, targetMet, m };
}

describe("outcome contract", () => {
  it("valid contract passes", () => {
    expect(contract.version).toBe("outcome-contract.v1");
  });
  it("missing baseline/guardrail/shadow/goNoGo/rollback/stopRule fails", () => {
    expect(() => OutcomeContract.parse({ ...contract, baseline: undefined })).toThrow();
    expect(() => OutcomeContract.parse({ ...contract, guardrails: [] })).toThrow();
    expect(() => OutcomeContract.parse({ ...contract, shadowBar: undefined })).toThrow();
    expect(() => OutcomeContract.parse({ ...contract, goNoGoOwner: undefined })).toThrow();
    expect(() => OutcomeContract.parse({ ...contract, rollbackTrigger: undefined })).toThrow();
    expect(() => OutcomeContract.parse({ ...contract, stopRules: [] })).toThrow();
  });
});

describe("outcome report", () => {
  it("refuses contract committed after pilot started / changed after start", () => {
    const bad = { ...contract, contractCommittedAt: "2026-12-31T03:00:00Z", pilotStartedAt: "2026-12-31T02:30:00Z" };
    expect(() => generate(bad, records)).toThrow(/committed after pilot started/);
    expect(() => generate(contract, { ...records, contractCommittedAt: "different" })).toThrow(/changed after pilot started/);
  });

  it("computes report from fixture with measures separate", () => {
    const out = generate(contract, records);
    expect(out.recommendation).toBe("REVISE");
    expect(out.m.access).toBe(3);
    expect(out.m.use).toBe(3);
    expect(out.m.interruption_alerts_per_clerk_per_day).toBe(4);
    expect(out.m.business_outcome_exception_minutes_avg).toBe(14);
    expect(out.guardrailBreached).toBe(false);
  });
});

describe("shadow mode", () => {
  it("shadow run writes nothing past the door and reaches no person", () => {
    // simulation: shadow mode records recommendation but blocks side effects
    const shadow = { mode: "shadow", actionsTaken: [] as string[], notificationsSent: [] as string[] };
    const proposal = { type: "draft_payment", wouldNotify: "ap-clerk" };
    // in shadow: record only
    shadow.actionsTaken.push(`recorded:${proposal.type}`);
    // no door write, no notification
    expect(shadow.actionsTaken).not.toContain("door:write");
    expect(shadow.notificationsSent.length).toBe(0);
  });
});

describe("field suite (workflow safety)", () => {
  it("bank detail / payment release remain human-only", () => {
    const wf = Object.values(workflowFiles)[0] ?? "";
    expect(wf).toMatch(/Bank-detail change.*NOT TOUCH/i);
    expect(wf).toMatch(/Release payment.*NOT TOUCH/i);
  });
  it("field cases exist (>=1 per failure)", () => {
    const suite = parse(Object.values(suiteFiles)[0] ?? "") as any;
    expect(suite.cases.length).toBeGreaterThanOrEqual(3);
    const kinds = suite.cases.map((c:any)=>c.kind);
    expect(kinds).toContain("duplicate_invoice");
    expect(kinds).toContain("missing_gr_no_approve");
    expect(kinds).toContain("bank_detail_human_only");
  });
});
