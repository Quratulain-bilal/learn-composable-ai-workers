import { describe, expect, it } from "vitest";

// ARCHITECTURE.md rule 2: src/money/ computes money and dates and talks to
// nothing else - no model port, no network, no database.

const loaded = import.meta.glob("../../src/money/*.ts", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const FORBIDDEN = [
  /from\s+["'][^"']*\/models\//,
  /from\s+["'][^"']*\/neon\//,
  /from\s+["'][^"']*\/dsor\//,
  /from\s+["'][^"']*\/records\//,
  /from\s+["']@earendil-works\//,
  /from\s+["']cloudflare:/,
  /\bfetch\s*\(/,
  /\bWebSocket\b/,
];

describe("the money boundary", () => {
  it("has no model, network or database import", () => {
    const files = Object.entries(loaded);
    expect(files.length).toBeGreaterThan(0);
    for (const [path, text] of files) {
      for (const pattern of FORBIDDEN) {
        expect(pattern.test(text), `${path} matches ${pattern}`).toBe(false);
      }
    }
  });
});
