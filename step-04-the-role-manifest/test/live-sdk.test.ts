import { env, runInDurableObject } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { SdkWorker, type Env } from "../src/sdk-worker";
import { NOVEMBER_TOTAL } from "../src/supplies";

const live = (env as { LIVE?: string }).LIVE === "1";

describe.skipIf(!live)("live Groq through the OpenAI Agents SDK", () => {
  it("answers from the read-only tool", async () => {
    const bindings = env as unknown as Env;
    const stub = bindings.SDK_WORKER.get(bindings.SDK_WORKER.idFromName("live-sdk"));

    const answer = await runInDurableObject(stub, async (instance) => {
      const worker = instance as SdkWorker;
      worker.useLiveForTest();
      return worker.ask(
        "What did we spend on supplies in 2026-11? Reply with the number.",
      );
    });

    console.log("LIVE SDK ANSWER:", answer);
    expect(answer).toContain(String(NOVEMBER_TOTAL));
  }, 60000);
});
