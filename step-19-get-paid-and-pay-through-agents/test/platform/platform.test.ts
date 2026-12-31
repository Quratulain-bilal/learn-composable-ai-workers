import { describe, expect, it } from "vitest";
import { ContractViolation, checkProcessStart, checkToolCall, type RoleContract } from "../../src/platform/contracts";
import { ModelRefusal, ModelRegistry, ModelRouter } from "../../src/platform/models";
import {
  AssignmentRouter,
  MemoryPlatformUsage,
  WorkerRegistry,
} from "../../src/platform/workers";

const categorizer = { id: "categorizer", instructions: "Suggest categories.", tools: ["suggest_category"] };

const contract: RoleContract = {
  workerId: "categorizer",
  tools: ["suggest_category"],
  processes: [],
  dataClasses: ["customer-financial"],
};

function models(): ModelRouter {
  const registry = new ModelRegistry();
  registry.add({
    id: "frontier",
    provider: "groq",
    model: "openai/gpt-oss-120b",
    allowedDataClasses: ["public", "customer-financial", "personal"],
    inputPerMTokUsd: "0.15",
    outputPerMTokUsd: "0.60",
  });
  registry.add({
    id: "open-weight",
    provider: "workers-ai",
    model: "@cf/qwen/qwen3-30b",
    allowedDataClasses: ["public"],
    inputPerMTokUsd: "0.05",
    outputPerMTokUsd: "0.10",
  });
  return new ModelRouter(registry, { categorize: ["open-weight", "frontier"] });
}

describe("control plane", () => {
  it("a suspended worker takes no assignments", async () => {
    const registry = new WorkerRegistry();
    registry.register(categorizer);
    const router = new AssignmentRouter(registry, new MemoryPlatformUsage());
    registry.suspend("categorizer");
    await expect(router.assign("co-a", "categorizer", "categorize")).rejects.toThrow(/suspended/);
  });

  it("retire is final", () => {
    const registry = new WorkerRegistry();
    registry.register(categorizer);
    registry.retire("categorizer");
    expect(() => registry.resume("categorizer")).toThrow(/retired/);
    expect(registry.canTakeWork("categorizer")).toBe(false);
  });

  it("versions increment and the current one is the latest", () => {
    const registry = new WorkerRegistry();
    registry.register(categorizer);
    const v2 = registry.register({ ...categorizer, tools: ["suggest_category", "list_transactions"] });
    expect(v2.version).toBe(2);
    expect(registry.current("categorizer").definition.tools).toContain("list_transactions");
  });

  it("company A never shares an instance or memory with company B, and usage is charged once each", async () => {
    const registry = new WorkerRegistry();
    registry.register(categorizer);
    const usage = new MemoryPlatformUsage();
    const router = new AssignmentRouter(registry, usage);

    const a = await router.assign("co-a", "categorizer", "categorize");
    const b = await router.assign("co-b", "categorizer", "categorize");

    expect(router.memoryOf("co-a", "categorizer")).toEqual([a.correlationId]);
    expect(router.memoryOf("co-b", "categorizer")).toEqual([b.correlationId]);

    const rowsA = await usage.listForCompany("co-a");
    expect(rowsA).toHaveLength(1);
    expect(rowsA[0]).toMatchObject({ companyId: "co-a", workerId: "categorizer", correlationId: a.correlationId });
    expect(rowsA.some((r) => r.correlationId === b.correlationId)).toBe(false);
    expect(await usage.listAll()).toHaveLength(2);
  });
});

describe("model router", () => {
  it("a request with customer-financial data never goes to a model not allowed for it", () => {
    const router = models();
    const chosen = router.route("categorize", "customer-financial");
    expect(chosen.id).toBe("frontier");
    // a fallback was taken and recorded, from the open-weight first choice
    expect(router.fallbacks.at(-1)).toMatchObject({ from: "open-weight", to: "frontier" });
  });

  it("public data uses the cheapest first choice", () => {
    const router = models();
    expect(router.route("categorize", "public").id).toBe("open-weight");
    expect(router.fallbacks).toHaveLength(0);
  });

  it("when no model allows the class, it refuses instead of sending", () => {
    const registry = new ModelRegistry();
    registry.add({
      id: "public-only",
      provider: "workers-ai",
      model: "x",
      allowedDataClasses: ["public"],
      inputPerMTokUsd: "0.05",
      outputPerMTokUsd: "0.10",
    });
    const router = new ModelRouter(registry, { categorize: ["public-only"] });
    expect(() => router.route("categorize", "personal")).toThrow(ModelRefusal);
  });

  it("cost is exact in micro-USD", () => {
    const router = models();
    // 1,000,000 in at 0.15 + 1,000,000 out at 0.60 = 0.75 USD = 750000 micro
    expect(router.costMicroUsd("frontier", 1_000_000, 1_000_000)).toBe(750_000n);
    expect(router.costMicroUsd("frontier", 1000, 500)).toBe(450n); // 0.00015 + 0.0003 USD
  });
});

describe("role contract in code", () => {
  it("a tool outside the contract is refused", () => {
    expect(() => checkToolCall(contract, "post_entries", "customer-financial")).toThrow(
      ContractViolation,
    );
  });

  it("a data class outside the contract is refused", () => {
    expect(() => checkToolCall(contract, "suggest_category", "personal")).toThrow(
      /data class 'personal'/,
    );
  });

  it("an allowed call passes and a disallowed process is refused", () => {
    expect(() => checkToolCall(contract, "suggest_category", "customer-financial")).not.toThrow();
    expect(() => checkProcessStart(contract, "monthly-close")).toThrow(ContractViolation);
  });
});
