import { describe, it, expect } from "vitest";
import { resolveModel } from "../../src/contracts/model-port";

const base = {
  tenant: "org:sunrise-bakery",
  taskClass: "routine" as const,
  incumbent: { provider: "groq", modelId: "llama" },
  allowedProviders: ["groq", "local"],
  prohibitedProviders: ["openai"],
};

describe("model port (policy first, then capability, then cost)", () => {
  it("forbidden provider gets zero bytes (rejected by policy)", () => {
    const d = resolveModel({
      ...base,
      candidates: [
        { provider: "openai", modelId: "gpt", qualifiedForDuty: true, capabilityFloorMet: true, costPer1kUsd: 0.01, available: true },
      ],
      allowedProviders: ["groq"],
      prohibitedProviders: ["openai"],
    });
    expect(d.ok).toBe(false);
    if (!d.ok) expect(d.reason).toBe("policy_denied");
  });

  it("disallowed provider choice is rejected even when cheap", () => {
    const d = resolveModel({
      ...base,
      candidates: [
        { provider: "openai", modelId: "cheap", qualifiedForDuty: true, capabilityFloorMet: true, costPer1kUsd: 0.0001, available: true },
        { provider: "groq", modelId: "llama", qualifiedForDuty: true, capabilityFloorMet: true, costPer1kUsd: 1, available: true },
      ],
    });
    expect(d.ok).toBe(true);
    if (d.ok) expect(d.route.provider).toBe("groq");
  });

  it("routes to capable model when cheap one lacks capability", () => {
    const d = resolveModel({
      ...base,
      candidates: [
        { provider: "groq", modelId: "tiny", qualifiedForDuty: true, capabilityFloorMet: false, costPer1kUsd: 0.01, available: true },
        { provider: "groq", modelId: "big", qualifiedForDuty: true, capabilityFloorMet: true, costPer1kUsd: 0.1, available: true },
      ],
    });
    expect(d.ok).toBe(true);
    if (d.ok) expect(d.route.modelId).toBe("big");
  });

  it("fallback stays inside the allowed set when provider is down", () => {
    const d = resolveModel({
      ...base,
      allowedProviders: ["groq", "local"],
      candidates: [
        { provider: "groq", modelId: "llama", qualifiedForDuty: true, capabilityFloorMet: true, costPer1kUsd: 0.01, available: false },
        { provider: "local", modelId: "local1", qualifiedForDuty: true, capabilityFloorMet: true, costPer1kUsd: 0.05, available: true },
        { provider: "openai", modelId: "gpt", qualifiedForDuty: true, capabilityFloorMet: true, costPer1kUsd: 0.001, available: true },
      ],
    });
    expect(d.ok).toBe(true);
    if (d.ok) expect(d.route.provider).toBe("local");
  });

  it("fails/waits when only allowed provider is down (never widen policy)", () => {
    const d = resolveModel({
      ...base,
      allowedProviders: ["groq"],
      candidates: [
        { provider: "groq", modelId: "llama", qualifiedForDuty: true, capabilityFloorMet: true, costPer1kUsd: 0.01, available: false },
        { provider: "openai", modelId: "gpt", qualifiedForDuty: true, capabilityFloorMet: true, costPer1kUsd: 0.001, available: true },
      ],
    });
    expect(d.ok).toBe(false);
    if (!d.ok) expect(d.reason).toBe("no_available_provider");
  });

  it("a policy change reroutes without changing runtime code", () => {
    const candidates = [
      { provider: "groq", modelId: "llama", qualifiedForDuty: true, capabilityFloorMet: true, costPer1kUsd: 0.02, available: true },
      { provider: "local", modelId: "local1", qualifiedForDuty: true, capabilityFloorMet: true, costPer1kUsd: 0.01, available: true },
    ] as const;
    // policy allows only local => routes to local
    const a = resolveModel({ ...base, allowedProviders: ["local"], candidates: [...candidates] });
    // policy allows only groq => routes to groq (same code, different policy)
    const b = resolveModel({ ...base, allowedProviders: ["groq"], candidates: [...candidates] });
    expect(a.ok && a.route.provider).toBe("local");
    expect(b.ok && b.route.provider).toBe("groq");
  });
});
