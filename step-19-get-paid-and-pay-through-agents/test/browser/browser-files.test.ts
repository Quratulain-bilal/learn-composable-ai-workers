import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { parseBrowserFile } from "../../src/contracts/browser.ts";
import { toolNames } from "../../src/tools";

// The browser files: what each company's worker may do in a browser, checked
// against the Role Contract at load - the contract's acceptance tests live
// here: no company, a host with a scheme or path, or a submit that is not an
// action in the contract is refused before anything runs.

const loaded = import.meta.glob("../../browser/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const files = Object.values(loaded).map((raw) => parseBrowserFile(parse(raw), toolNames));

describe("browser files", () => {
  it("there is one per company, and each is a valid file", () => {
    expect(files.map((f) => f.orgId).sort()).toEqual(["org:crescent-sweets", "org:sunrise-bakery"]);
  });

  it("Sunrise may submit the remittance advice; Crescent may not", () => {
    const sunrise = files.find((f) => f.orgId === "org:sunrise-bakery");
    const crescent = files.find((f) => f.orgId === "org:crescent-sweets");
    expect(sunrise?.maySubmit).toContain("submit_remittance_advice");
    expect(crescent?.maySubmit).toHaveLength(0);
  });

  it("each has its own sign-in and only the owner takes over", () => {
    for (const file of files) {
      expect(file.signIn.vaultService).toMatch(/^portal/);
      expect(file.takeOverBy).toEqual(["owner"]);
    }
    expect(new Set(files.map((f) => f.signIn.vaultService)).size).toBe(2);
  });

  it("refuses a file with no company at load", () => {
    expect(() =>
      parseBrowserFile(
        {
          allowedDomains: [],
          signIn: { vaultService: "portal", accountCode: "MF-0091" },
          mayRead: [],
          maySubmit: [],
        },
        toolNames,
      ),
    ).toThrow();
  });

  it("refuses a hostname with a scheme or path at load", () => {
    const base = {
      orgId: "org:sunrise-bakery",
      signIn: { vaultService: "portal", accountCode: "MF-0091" },
      mayRead: [],
      maySubmit: [],
    };
    expect(() => parseBrowserFile({ ...base, allowedDomains: ["https://portal.example.com"] }, toolNames)).toThrow();
    expect(() => parseBrowserFile({ ...base, allowedDomains: ["portal.example.com/login"] }, toolNames)).toThrow();
  });

  it("refuses a submit that is not an action in the Role Contract at load", () => {
    const base = {
      orgId: "org:sunrise-bakery",
      allowedDomains: [],
      signIn: { vaultService: "portal", accountCode: "MF-0091" },
      mayRead: [],
    };
    // The old placeholder name: not a tool, not in the contract - refused.
    expect(() => parseBrowserFile({ ...base, maySubmit: ["remittance-advice"] }, toolNames)).toThrow(
      /Role Contract/,
    );
  });
});
