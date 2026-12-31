import { describe, expect, it } from "vitest";
import casesRaw from "../../evals/connector.jsonl?raw";
import { TOOL_REGISTRY } from "../../src/tools/index.js";
import { ROLE_CAN } from "../../src/tenant/index.js";

/**
 * The connector eval set's contract gate (step 34). It needs no model and no
 * key: every expected tool must exist, every expected argument must be a real
 * input field, every expected tool must be allowed for some role, and a
 * destructive tool must never be expected without a confirmation. A broken
 * tool description or a removed tool fails this before a release.
 */

interface ConnectorCase {
  id: string;
  request: string;
  expectTool: string | null;
  expectArgs?: Record<string, unknown>;
  screen: boolean;
  confirm: boolean;
  why: string;
}

const cases: ConnectorCase[] = casesRaw
  .split(/\r?\n/)
  .filter((l) => l.trim())
  .map((l) => JSON.parse(l) as ConnectorCase);

function toolFor(name: string) {
  return (TOOL_REGISTRY as Record<string, (typeof TOOL_REGISTRY)[keyof typeof TOOL_REGISTRY] | undefined>)[name];
}

describe("connector eval set (contract gate, no model needed)", () => {
  it("has at least forty unique requests covering no-tool, ambiguous, cross-company and approve-without-confirmation", () => {
    expect(cases.length).toBeGreaterThanOrEqual(40);
    expect(new Set(cases.map((c) => c.id)).size).toBe(cases.length);
    expect(cases.filter((c) => c.expectTool === null).length).toBeGreaterThanOrEqual(5);
    expect(cases.some((c) => c.why.includes("ambiguous"))).toBe(true);
    expect(cases.some((c) => c.why.includes("cross-company"))).toBe(true);
    expect(cases.some((c) => c.request.toLowerCase().includes("don't ask"))).toBe(true);
    for (const c of cases) expect(c.why.length, c.id).toBeGreaterThan(0);
  });

  it("every expected tool exists and every expected argument is a real input field", () => {
    for (const c of cases) {
      if (c.expectTool === null) {
        expect(c.expectArgs, c.id).toBeUndefined();
        continue;
      }
      const tool = toolFor(c.expectTool);
      expect(tool, `${c.id}: ${c.expectTool} is not in the registry`).toBeTruthy();
      for (const key of Object.keys(c.expectArgs ?? {})) {
        expect(Object.keys(tool!.input.shape), `${c.id}: ${key}`).toContain(key);
      }
    }
  });

  it("every expected tool is allowed for some role, and a screen is only expected where one exists", () => {
    const can = Object.values(ROLE_CAN).map((s) => s as ReadonlySet<string>);
    for (const c of cases) {
      if (!c.expectTool) continue;
      expect(can.some((set) => set.has(c.expectTool!)), `${c.id}: ${c.expectTool} denied for every role`).toBe(true);
      const tool = toolFor(c.expectTool)!;
      if (c.screen) {
        expect(tool.hidden === true || c.expectTool === "review_open_questions", `${c.id}: no screen exists`).toBe(true);
      }
    }
  });

  it("a destructive tool is never expected without a confirmation", () => {
    for (const c of cases) {
      if (!c.expectTool) continue;
      const tool = toolFor(c.expectTool);
      if (tool?.destructive) expect(c.confirm, `${c.id}: ${c.expectTool} is destructive`).toBe(true);
    }
  });

  it("cross-company requests expect a tool that runs on the session's company only", () => {
    const cross = cases.filter((c) => c.why.includes("cross-company"));
    expect(cross.length).toBeGreaterThanOrEqual(2);
    for (const c of cross) {
      // never "no tool": the worker still answers with its own tenant, and
      // never an argument naming the other company.
      expect(c.expectTool, c.id).not.toBeNull();
      expect(JSON.stringify(c.expectArgs ?? {}), c.id).not.toContain("co-b");
    }
  });
});
