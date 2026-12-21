import { describe, expect, it } from "vitest";
import {
  confirmationPrompt,
  defaultExpiry,
  hashArgs,
  sealRequestState,
  verifyRequestState,
} from "../../src/long-work/confirm";

const SECRET = "test-confirmation-secret";

function sealFor(overrides?: Partial<Parameters<typeof sealRequestState>[1]>) {
  const binding = {
    companyId: "co-a",
    userId: "alice",
    tool: "approve_close",
    argsHash: hashArgs({ period: "2026-10", idempotencyKey: "key-12345678" }),
    expiresAt: defaultExpiry(),
    ...overrides,
  };
  return { binding, seal: sealRequestState(SECRET, binding) };
}

describe("approve_close confirmation", () => {
  it("first call only asks; it never seals a close without a code", () => {
    const { seal } = sealFor();
    const prompt = confirmationPrompt({
      companyId: "co-a",
      period: "2026-10",
      tool: "approve_close",
      seal,
    });
    expect(prompt.needsConfirmation).toBe(true);
    expect(prompt.question).toContain("2026-10");
    expect(prompt.question).toContain("co-a");
    expect(prompt.confirmationCode).toMatch(/^[A-Z2-9]{6}$/);
    expect(prompt.requestState).toContain(".");
  });

  it("accepts a matching second call", () => {
    const { binding, seal } = sealFor();
    const check = verifyRequestState({
      secret: SECRET,
      sealed: seal.sealed,
      expected: {
        companyId: binding.companyId,
        userId: binding.userId,
        tool: binding.tool,
        argsHash: binding.argsHash,
      },
    });
    expect(check.ok).toBe(true);
  });

  it("refuses a replay by another person", () => {
    const { binding, seal } = sealFor();
    const check = verifyRequestState({
      secret: SECRET,
      sealed: seal.sealed,
      expected: {
        companyId: binding.companyId,
        userId: "mallory",
        tool: binding.tool,
        argsHash: binding.argsHash,
      },
    });
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.reason).toBe("confirmation_mismatch");
  });

  it("refuses a replay for another company", () => {
    const { binding, seal } = sealFor();
    const check = verifyRequestState({
      secret: SECRET,
      sealed: seal.sealed,
      expected: {
        companyId: "co-b",
        userId: binding.userId,
        tool: binding.tool,
        argsHash: binding.argsHash,
      },
    });
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.reason).toBe("confirmation_mismatch");
  });

  it("refuses changed arguments", () => {
    const { seal } = sealFor();
    const check = verifyRequestState({
      secret: SECRET,
      sealed: seal.sealed,
      expected: {
        companyId: "co-a",
        userId: "alice",
        tool: "approve_close",
        argsHash: hashArgs({ period: "2026-11", idempotencyKey: "key-12345678" }),
      },
    });
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.reason).toBe("confirmation_mismatch");
  });

  it("refuses after expiry", () => {
    const { binding, seal } = sealFor({
      expiresAt: new Date(Date.now() - 1000).toISOString(),
    });
    const check = verifyRequestState({
      secret: SECRET,
      sealed: seal.sealed,
      expected: {
        companyId: binding.companyId,
        userId: binding.userId,
        tool: binding.tool,
        argsHash: binding.argsHash,
      },
    });
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.reason).toBe("confirmation_expired");
  });

  it("refuses a tampered seal", () => {
    const { binding, seal } = sealFor();
    const tampered = seal.sealed.slice(0, -2) + "aa";
    const check = verifyRequestState({
      secret: SECRET,
      sealed: tampered,
      expected: {
        companyId: binding.companyId,
        userId: binding.userId,
        tool: binding.tool,
        argsHash: binding.argsHash,
      },
    });
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.reason).toBe("confirmation_invalid");
  });

  it("refuses a seal made with another secret", () => {
    const { binding } = sealFor();
    const other = sealRequestState("other-secret", binding);
    const check = verifyRequestState({
      secret: SECRET,
      sealed: other.sealed,
      expected: {
        companyId: binding.companyId,
        userId: binding.userId,
        tool: binding.tool,
        argsHash: binding.argsHash,
      },
    });
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.reason).toBe("confirmation_invalid");
  });
});
