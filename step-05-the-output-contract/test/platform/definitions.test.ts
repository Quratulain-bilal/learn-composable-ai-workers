import { describe, expect, it } from "vitest";
import { TOOL_REGISTRY } from "../../src/tools";
import { WORKER_DEFINITIONS, contractFor, registerAll } from "../../src/platform/definitions";
import { FixedWindowLimiter } from "../../src/platform/rate-limit";
import { WorkerRegistry } from "../../src/platform/workers";

describe("worker definitions", () => {
  it("every worker's tools exist and match its contract", () => {
    for (const { definition, contract } of WORKER_DEFINITIONS) {
      expect(definition.id).toBe(contract.workerId);
      expect([...definition.tools].sort()).toEqual([...contract.tools].sort());
      for (const tool of definition.tools) {
        expect(TOOL_REGISTRY).toHaveProperty(tool);
      }
    }
  });

  it("only the close worker may post entries or approve", () => {
    for (const worker of ["categorizer", "owner-questions"] as const) {
      expect(contractFor(worker).tools).not.toContain("post_entries");
      expect(contractFor(worker).tools).not.toContain("approve_close");
    }
    expect(contractFor("close").tools).toContain("post_entries");
    expect(contractFor("close").processes).toContain("monthly-close");
  });

  it("registerAll makes every worker active", () => {
    const registry = new WorkerRegistry();
    registerAll(registry);
    for (const { definition } of WORKER_DEFINITIONS) {
      expect(registry.canTakeWork(definition.id)).toBe(true);
      expect(registry.current(definition.id).version).toBe(1);
    }
  });
});

describe("rate limiter", () => {
  it("allows up to the limit then refuses until the window resets", () => {
    const limiter = new FixedWindowLimiter(2, 60_000);
    expect(limiter.check("key-1", 0).allowed).toBe(true);
    expect(limiter.check("key-1", 1).allowed).toBe(true);
    const third = limiter.check("key-1", 2);
    expect(third.allowed).toBe(false);
    expect(third.retryAfter).toBe(60);
    expect(limiter.check("key-1", 60_000).allowed).toBe(true);
  });

  it("one key's limit does not affect another", () => {
    const limiter = new FixedWindowLimiter(1, 60_000);
    expect(limiter.check("key-1", 0).allowed).toBe(true);
    expect(limiter.check("key-1", 1).allowed).toBe(false);
    expect(limiter.check("key-2", 1).allowed).toBe(true);
  });
});
