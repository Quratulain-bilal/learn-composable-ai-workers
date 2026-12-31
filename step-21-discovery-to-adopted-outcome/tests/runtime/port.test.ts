import { describe, it, expect } from "vitest";
import { PiDurableRuntimeAdapter } from "../../src/runtime/pi-durable/adapter";
import { OpenAIAgentsRuntimeAdapter } from "../../src/runtime/openai-agents/adapter";
import { adapterFor } from "../../src/runtime/index";
import type { RoleManifest } from "../../src/contracts/role-manifest";

const manifest: RoleManifest = {
  roleId: "ledger-ops",
  version: "0.1.0",
  description: "test",
  runtimeAdapter: "pi-durable",
  tools: [],
  budget: { maxUsd: 1, maxTurns: 5 },
} as any;

function memStore() {
  const m = new Map<string, Record<string, unknown>>();
  return {
    async get(id: string) { return m.get(id) ?? null; },
    async put(id: string, patch: Record<string, unknown>) { m.set(id, { ...(m.get(id) ?? {}), ...patch }); },
    dump: () => m,
  };
}

describe("runtime port (pi-durable adapter)", () => {
  it("a run that finishes", async () => {
    const store = memStore();
    const rt = new PiDurableRuntimeAdapter({ taskStore: store, execute: async () => ({ ok: true, costUsd: 0.01, turns: 1, output: { done: true } }) });
    const h = await rt.start({ runId: "r1", taskId: "t1", tenant: "org:sunrise-bakery", manifest, input: { x: 1 } });
    expect(h.status).toBe("completed");
    expect((await rt.status("r1"))?.status).toBe("completed");
    const ev = await rt.events("r1");
    expect(ev.map(e => e.kind)).toContain("started");
    expect(ev.map(e => e.kind)).toContain("completed");
  });

  it("a run stopped by its budget", async () => {
    const store = memStore();
    const rt = new PiDurableRuntimeAdapter({ taskStore: store, execute: async () => ({ ok: true, costUsd: 5, turns: 1 }) });
    const h = await rt.start({ runId: "r2", taskId: "t2", tenant: "org:sunrise-bakery", manifest, input: {}, budgetLimitUsd: 1 });
    expect(h.status).toBe("budget_stopped");
    expect((await rt.events("r2")).some(e => e.kind === "budget_stopped")).toBe(true);
  });

  it("sleeps for an approval and wakes after a simulated delay; waking event carries task identity", async () => {
    const store = memStore();
    const rt = new PiDurableRuntimeAdapter({ taskStore: store, execute: async (inp: any) => ({ ok: true, costUsd: 0.01, turns: 1, output: { woke: !!inp.resumed } }) });
    await rt.start({ runId: "r3", taskId: "t3", tenant: "org:sunrise-bakery", manifest, input: { job: "close" } });
    const slept = await rt.sleep("r3", { kind: "approval", ref: "approval-1" });
    expect(slept.status).toBe("sleeping");
    // waitingFor written to task record BEFORE sleep returned
    const rec = await store.get("t3");
    expect(rec?.status).toBe("sleeping");
    expect((rec?.waitingFor as any)?.kind).toBe("approval");
    expect(rec?.runId).toBe("r3");
    // simulated delay / restart: new adapter instance, no in-memory run
    const rt2 = new PiDurableRuntimeAdapter({ taskStore: store, execute: async () => ({ ok: true, costUsd: 0.01, turns: 1, output: { resumed: true } }) });
    const woken = await rt2.wake({ runId: "r3", taskId: "t3", tenant: "org:sunrise-bakery", event: { kind: "approval.granted", ref: "approval-1" } });
    expect(woken.status).toBe("completed");
    expect((await store.get("t3"))?.status).toBe("running" /* then completed in store by adapter start/complete flow; status set on wake */ || "running");
  });

  it("sleeps and is woken by a new event on its task (the 08:30 debit) after restart", async () => {
    const store = memStore();
    const rt = new PiDurableRuntimeAdapter({ taskStore: store, execute: async () => ({ ok: true, costUsd: 0.0, turns: 1 }) });
    await rt.start({ runId: "r4", taskId: "task-0800", tenant: "org:sunrise-bakery", manifest, input: { check: "balance" } });
    await rt.sleep("r4", { kind: "event", ref: "bank.debit" });
    // 08:15 restart simulated: fresh adapter, only task record survives
    const rtAfterRestart = new PiDurableRuntimeAdapter({ taskStore: store, execute: async () => ({ ok: true, costUsd: 0, turns: 1, output: "debit seen" }) });
    const woke = await rtAfterRestart.wake({ runId: "r4", taskId: "task-0800", tenant: "org:sunrise-bakery", event: { kind: "bank.debit", at: "2027-03-01T08:30:00+05:00" } });
    expect(woke.status).toBe("completed");
    expect((await store.get("task-0800"))?.waitingFor).toBeNull();
  });

  it("a run killed while asleep and the same event delivered again does not duplicate completion", async () => {
    const store = memStore();
    const rt = new PiDurableRuntimeAdapter({ taskStore: store, execute: async () => ({ ok: true, costUsd: 0, turns: 1 }) });
    await rt.start({ runId: "r5", taskId: "t5", tenant: "org:sunrise-bakery", manifest, input: {} });
    await rt.sleep("r5", { kind: "approval", ref: "a1" });
    const rt2 = new PiDurableRuntimeAdapter({ taskStore: store, execute: async () => ({ ok: true, costUsd: 0, turns: 1 }) });
    const first = await rt2.wake({ runId: "r5", taskId: "t5", tenant: "org:sunrise-bakery", event: { kind: "approval.granted", ref: "a1" } });
    expect(first.status).toBe("completed");
    // same event again - should not throw or duplicate (idempotent at adapter level)
    const second = await rt2.wake({ runId: "r5", taskId: "t5", tenant: "org:sunrise-bakery", event: { kind: "approval.granted", ref: "a1" } });
    expect(second.status).toBe("completed");
    const completedEvents = (await rt2.events("r5")).filter(e => e.kind === "completed");
    expect(completedEvents.length).toBe(1);
  });

  it("returns failed when runtime returns raw/invalid output for a decision-required run", async () => {
    const store = memStore();
    const rt = new PiDurableRuntimeAdapter({ taskStore: store, execute: async () => ({ ok: false, costUsd: 0, turns: 1, output: "raw text not a decision" }) });
    const h = await rt.start({ runId: "r6", taskId: "t6", tenant: "org:sunrise-bakery", manifest, input: { needsDecision: true } });
    expect(h.status).toBe("failed");
  });

  it("refuses a manifest that asks for a capability it doesn't have", async () => {
    const store = memStore();
    const rt = new OpenAIAgentsRuntimeAdapter({ taskStore: store, execute: async () => ({ ok: true }) });
    const needsSleep = { ...manifest, runtimeAdapter: "openai-agents", metadata: { needsSleep: true } } as any;
    await expect(rt.start({ runId: "r7", taskId: "t7", tenant: "org:sunrise-bakery", manifest: needsSleep, input: {} })).rejects.toThrow(/sleep/);
  });
});

describe("adapterFor", () => {
  it("picks adapter from manifest and is the single entrypoint", async () => {
    const store = memStore();
    const rt = adapterFor({ ...manifest, runtimeAdapter: "pi-durable" } as any, { taskStore: store, execute: async () => ({ ok: true }) });
    const h = await rt.start({ runId: "r8", taskId: "t8", tenant: "org:sunrise-bakery", manifest, input: {} });
    expect(h.runtime).toBe("pi-durable");
  });

  it("picks the second runtime adapter (openai-agents) by manifest", async () => {
    const store = memStore();
    const m = { ...manifest, runtimeAdapter: "openai-agents" } as any;
    const rt = adapterFor(m, { taskStore: store, execute: async () => ({ ok: true }) });
    const h = await rt.start({ runId: "r9", taskId: "t9", tenant: "org:sunrise-bakery", manifest: m, input: {} });
    expect(h.runtime).toBe("openai-agents");
  });
});

describe("runtime port (openai-agents adapter)", () => {
  it("runs and completes (fresh run per wake model)", async () => {
    const store = memStore();
    const rt = new OpenAIAgentsRuntimeAdapter({ taskStore: store, execute: async () => ({ ok: true, costUsd: 0.01, turns: 1, output: { done: true } }) });
    const m = { ...manifest, runtimeAdapter: "openai-agents" } as any;
    const h = await rt.start({ runId: "oa1", taskId: "ot1", tenant: "org:sunrise-bakery", manifest: m, input: {} });
    expect(h.status).toBe("completed");
  });

  it("wakes from task record after restart (no durable sleep, honest resume)", async () => {
    const store = memStore();
    await store.put("ot2", { taskId: "ot2", tenant: "org:sunrise-bakery", status: "sleeping", waitingFor: { kind: "event", ref: "bank.debit" }, manifest: { ...manifest, runtimeAdapter: "openai-agents" } });
    const rt = new OpenAIAgentsRuntimeAdapter({ taskStore: store, execute: async () => ({ ok: true, costUsd: 0, turns: 1 }) });
    const w = await rt.wake({ runId: "oa2", taskId: "ot2", tenant: "org:sunrise-bakery", event: { kind: "bank.debit" } });
    expect(w.status).toBe("completed");
    expect(w.runtime).toBe("openai-agents");
  });
});
