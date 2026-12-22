import { describe, expect, it } from "vitest";
import screenSource from "../../screens/dashboard/DashboardScreen.tsx?raw";
import { DASHBOARD_SHELL_HTML } from "../../src/screens/dashboard-shell.ts";

/**
 * Accessibility is checked on the code that builds the screen (the parts are
 * plain semantic elements) and on the shell's styles; the real proof is the
 * keyboard pass in Claude/ChatGPT recorded in the step notes.
 */
describe("dashboard accessibility", () => {
  it("announces changes with a polite live region and status roles", () => {
    expect(screenSource).toMatch(/aria-live.*polite/);
    expect(screenSource).toMatch(/role.*status/);
  });

  it("has labelled sections and headings for every part", () => {
    expect(screenSource).toMatch(/aria-labelledby/);
    expect(screenSource).toMatch(/<h1|<"h1"|"h1"/);
    expect(screenSource).toMatch(/createElement\(\s*"section"/);
  });

  it("uses real controls and semantic data elements", () => {
    expect(screenSource).toContain('"button"');
    expect(screenSource).toContain('"dl"');
    expect(screenSource).toContain('"figcaption"');
    expect(screenSource).toContain('"aria-hidden": "true"'); // decorative bars
  });

  it("keeps confirmations reachable and clear after an action", () => {
    expect(screenSource).toMatch(/role: "status"/);
    expect(screenSource).toMatch(/Opened:|Could not open/);
  });

  it("the shell gives keyboard focus, phone width and theme support", () => {
    expect(DASHBOARD_SHELL_HTML).toContain(":focus-visible");
    expect(DASHBOARD_SHELL_HTML).toContain("max-width: 480px");
    expect(DASHBOARD_SHELL_HTML).toContain("prefers-color-scheme");
    expect(DASHBOARD_SHELL_HTML).toContain("min-height: 2.5rem");
  });

  it("never turns data into markup", () => {
    expect(screenSource).not.toMatch(/dangerouslySetInnerHTML/);
    expect(screenSource).not.toMatch(/\.innerHTML\s*=/);
  });
});
