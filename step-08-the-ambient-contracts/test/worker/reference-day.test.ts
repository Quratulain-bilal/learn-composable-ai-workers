import { createExecutionContext, env, runInDurableObject } from "cloudflare:test";
import { fauxAssistantMessage, fauxText, fauxToolCall } from "../../src/models/faux";
import { describe, expect, it } from "vitest";
import sourcesWorker from "../../sources/src/index";
import { callSourcesTool } from "../../src/sources/client";
import { PiWorker, getConversationStub, type Env } from "../../src/pi-worker";

const tokens = {
  "tok-sunrise": "org:sunrise-bakery",
  "tok-crescent": "org:crescent-sweets",
};

function sourcesFetcher(): Fetcher {
  return {
    fetch: (request: Request) =>
      sourcesWorker.fetch(
        request,
        { TENANT_TOKENS: JSON.stringify(tokens) },
        createExecutionContext(),
      ),
  } as Fetcher;
}

function stub(conversationId: string, companyId = "test-company") {
  const bindings = env as unknown as Env;
  return getConversationStub(bindings.PI_WORKER, companyId, conversationId);
}

describe("the worker and the sandbox sources", () => {
  it("answers a level-0 question through the MCP sources, with a source ID, on a recorded budget", async () => {
    const { answer, toolCalls, run } = await runInDurableObject(stub("rd-1"), async (instance) => {
      const worker = instance as PiWorker;
      worker.toolCalls = 0;
      worker.setSourcesForTest(sourcesFetcher(), "tok-sunrise");
      worker.setClockForTest("2027-03-03T08:00:00+05:00");
      await worker.setFauxResponses([
        fauxAssistantMessage([fauxToolCall("bank_transactions", {})], { stopReason: "toolUse" }),
        fauxAssistantMessage([
          fauxText("The morning balance is 210,000 PKR (bank/2027-03-03/opening)."),
        ]),
      ]);
      const a = await worker.ask("What is the balance this morning?", "rd-1");
      return { answer: a, toolCalls: worker.toolCalls, run: worker.lastRun };
    });

    expect(answer).toContain("210,000");
    expect(answer).toContain("bank/2027-03-03/opening");
    expect(toolCalls).toBe(1);
    expect(run?.turns).toBe(1);
    expect(run?.maxTurns).toBeGreaterThan(0);
    expect(run?.stopped).toBeUndefined();
  });

  it("stops calling tools when the run's turn budget is used up", async () => {
    const { answer, toolCalls } = await runInDurableObject(stub("rd-2"), async (instance) => {
      const worker = instance as PiWorker;
      worker.toolCalls = 0;
      worker.budget = { maxTurns: 1, maxSeconds: 120, maxCostUsd: 0.05 };
      worker.setSourcesForTest(sourcesFetcher(), "tok-sunrise");
      await worker.setFauxResponses([
        fauxAssistantMessage([fauxToolCall("bank_transactions", {})], { stopReason: "toolUse" }),
        fauxAssistantMessage([fauxToolCall("mail_search", { query: "MF-2291" })], {
          stopReason: "toolUse",
        }),
        fauxAssistantMessage([fauxText("Stopped at the budget.")]),
      ]);
      const a = await worker.ask("Keep looking.", "rd-2");
      return { answer: a, toolCalls: worker.toolCalls };
    });

    expect(answer).toBe("Stopped at the budget.");
    expect(toolCalls).toBe(2); // the second call was attempted and refused by the budget
  });

  it("keeps the tenant on the sources side: the same call with the other token sees nothing of Sunrise's", async () => {
    const config = { fetcher: sourcesFetcher(), now: "2027-03-03T08:30:00+05:00" };
    const hers = await callSourcesTool({ ...config, token: "tok-sunrise" }, "documents_read", {
      sourceId: "doc/mf-2291",
    });
    expect(hers).toContain("PKR 84,000");
    const his = await callSourcesTool({ ...config, token: "tok-crescent" }, "documents_read", {
      sourceId: "doc/mf-2291",
    });
    expect(his).not.toContain("84,000");
    const anonymous = await callSourcesTool({ ...config, token: "not-a-token" }, "documents_read", {});
    expect(anonymous).toContain("unverified caller");
  });
});
