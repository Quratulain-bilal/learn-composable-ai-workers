import { afterEach, describe, expect, it, vi } from "vitest";
import { neonHttpQuery } from "../../src/neon/http-sql";

const CONN = "postgresql://user:secret@ep-example-123.eu-central-1.aws.neon.tech/neondb";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("neonHttpQuery", () => {
  it("POSTs the query and params to the host's /sql endpoint and returns the rows", async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ rows: [{ company_id: "co-a" }] }), { status: 200 });
    });

    const q = neonHttpQuery(CONN);
    const rows = await q<{ company_id: string }>("SELECT company_id FROM memberships WHERE company_id = $1", ["co-a"]);

    expect(rows).toEqual([{ company_id: "co-a" }]);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe("https://ep-example-123.eu-central-1.aws.neon.tech/sql");
    const body = JSON.parse(String(calls[0]?.init.body)) as { query: string; params: unknown[] };
    expect(body.query).toContain("FROM memberships");
    expect(body.params).toEqual(["co-a"]);
    const headers = calls[0]?.init.headers as Record<string, string>;
    expect(headers["Content-Type"]).toBe("application/json");
  });

  it("throws on a failed request and never puts the connection string in the message", async () => {
    vi.stubGlobal("fetch", async () => new Response("nope", { status: 500 }));
    const q = neonHttpQuery(CONN);
    await expect(q("SELECT 1", [])).rejects.toThrow(/HTTP 500/);
    await expect(q("SELECT 1", [])).rejects.not.toThrow(/secret/);
  });

  it("returns an empty array when the response has no rows", async () => {
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({}), { status: 200 }));
    const q = neonHttpQuery(CONN);
    expect(await q("SELECT 1 WHERE false", [])).toEqual([]);
  });
});
