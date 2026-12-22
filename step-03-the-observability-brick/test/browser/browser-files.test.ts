import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { CompanyBrowserFile } from "../../src/browser/session.ts";

// The browser files: what each company's worker may do in a browser.

const loaded = import.meta.glob("../../fixtures/browser/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const files = Object.values(loaded).map((raw) => CompanyBrowserFile.parse(parse(raw)));

describe("browser files", () => {
  it("there is one per company, and each is a valid file", () => {
    expect(files.map((f) => f.orgId).sort()).toEqual(["org:crescent-sweets", "org:sunrise-bakery"]);
  });

  it("Sunrise may submit the remittance advice; Crescent may not", () => {
    const sunrise = files.find((f) => f.orgId === "org:sunrise-bakery");
    const crescent = files.find((f) => f.orgId === "org:crescent-sweets");
    expect(sunrise?.maySubmit).toContain("remittance-advice");
    expect(crescent?.maySubmit).toHaveLength(0);
  });

  it("each has its own sign-in and only the owner takes over", () => {
    for (const file of files) {
      expect(file.signIn.vaultService).toMatch(/^portal/);
      expect(file.takeOverBy).toEqual(["owner"]);
    }
    expect(new Set(files.map((f) => f.signIn.vaultService)).size).toBe(2);
  });
});
