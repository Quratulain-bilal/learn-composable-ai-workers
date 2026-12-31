import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { parseComputerFile } from "../../src/contracts/computer.ts";
import { toolNames } from "../../src/tools";

// The computer files: the machine each company's worker may start, checked
// against the Role Contract at load - no company, a host with a scheme or
// path, or a job that is not an action in the contract is refused before
// anything runs.

const loaded = import.meta.glob("../../computer/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const files = Object.values(loaded).map((raw) => parseComputerFile(parse(raw), toolNames));

const limits = { idleMinutes: 5, perRunMaxMinutes: 10, machineMaxMinutes: 30, maxCostUsd: 1 };

describe("computer files", () => {
  it("there is one per company, and each is a valid file", () => {
    expect(files.map((f) => f.orgId).sort()).toEqual(["org:crescent-sweets", "org:sunrise-bakery"]);
  });

  it("Sunrise may run the job tool; Crescent has no jobs yet", () => {
    const sunrise = files.find((f) => f.orgId === "org:sunrise-bakery");
    const crescent = files.find((f) => f.orgId === "org:crescent-sweets");
    expect(sunrise?.jobs).toContain("run_computer_job");
    expect(crescent?.jobs).toHaveLength(0);
  });

  it("neither company reaches a host by default - empty is the only default", () => {
    for (const file of files) expect(file.hosts).toHaveLength(0);
  });

  it("refuses a file with no company at load", () => {
    expect(() =>
      parseComputerFile(
        { image: "bricks-step-10-workbook:1.0.0", jobs: [], hosts: [], files: { read: [], write: [] }, limits },
        toolNames,
      ),
    ).toThrow();
  });

  it("refuses a host with a scheme or path at load", () => {
    const base = {
      orgId: "org:sunrise-bakery",
      image: "bricks-step-10-workbook:1.0.0",
      jobs: [],
      files: { read: [], write: [] },
      limits,
    };
    expect(() => parseComputerFile({ ...base, hosts: ["https://evil.example.com"] }, toolNames)).toThrow();
    expect(() => parseComputerFile({ ...base, hosts: ["evil.example.com/path"] }, toolNames)).toThrow();
  });

  it("refuses a job that is not an action in the Role Contract at load", () => {
    const base = {
      orgId: "org:sunrise-bakery",
      image: "bricks-step-10-workbook:1.0.0",
      hosts: [],
      files: { read: [], write: [] },
      limits,
    };
    // Free-form code under any other name: not a tool, not in the contract.
    expect(() => parseComputerFile({ ...base, jobs: ["run arbitrary code"] }, toolNames)).toThrow(
      /Role Contract/,
    );
  });
});
