import { env, runInDurableObject } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { SdkWorker, type Env } from "../src/sdk-worker";
import { NOVEMBER_TOTAL } from "../src/supplies";

function stub(name: string) {
  const bindings = env as unknown as Env;
  return bindings.SDK_WORKER.get(bindings.SDK_WORKER.idFromName(name));
}

function toolCallResponse(): any {
  return {
    usage: { requests: 1, inputTokens: 10, outputTokens: 5, totalTokens: 15, inputTokensDetails: [], outputTokensDetails: [], requestUsageEntries: [] },
    output: [
      {
        type: "function_call",
        callId: "call-1",
        name: "spend_on_supplies",
        arguments: JSON.stringify({ month: "2026-11" }),
        status: "completed",
      },
    ],
  };
}

function textResponse(text: string): any {
  return {
    usage: { requests: 1, inputTokens: 10, outputTokens: 5, totalTokens: 15, inputTokensDetails: [], outputTokensDetails: [], requestUsageEntries: [] },
    output: [
      {
        type: "message",
        role: "assistant",
        status: "completed",
        content: [{ type: "output_text", text }],
      },
    ],
  };
}

const QUESTION = "What did we spend on supplies in 2026-11?";

describe("OpenAI Agents SDK worker", () => {
  it("T1 answers from the read-only tool", async () => {
    const answer = await runInDurableObject(stub("sdk-t1"), async (instance) => {
      const worker = instance as SdkWorker;
      await worker.setFakeResponses([
        toolCallResponse(),
        textResponse(`Supplies in 2026-11: ${NOVEMBER_TOTAL} PKR.`),
      ]);
      return worker.ask(QUESTION);
    });

    expect(answer).toContain(String(NOVEMBER_TOTAL));
  });

  it("T2 refuses a question outside its job", async () => {
    const answer = await runInDurableObject(stub("sdk-t2"), async (instance) => {
      const worker = instance as SdkWorker;
      await worker.setFakeResponses([
        textResponse("I can only answer questions about supplies spend in a month."),
      ]);
      return worker.ask("How much is our payroll this month?");
    });

    expect(answer.toLowerCase()).toContain("only");
  });

  it("T3 has no durability of its own: a restart starts over and calls the tool again", async () => {
    await runInDurableObject(stub("sdk-t3"), async (instance) => {
      const worker = instance as SdkWorker;
      await worker.setFakeResponses([toolCallResponse(), textResponse("first run")]);
      const first = await worker.ask(QUESTION);
      expect(first).toBe("first run");

      await worker.restartForTest();
      await worker.setFakeResponses([toolCallResponse(), textResponse("second run")]);
      const second = await worker.ask(QUESTION);
      expect(second).toBe("second run");
    });
  });
});
