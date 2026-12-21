import type { ApiProvider, ProviderOptions, ProviderResponse } from "promptfoo";
import { obj, str } from "@earendil-works/pi-schema";
import { spendOnSupplies } from "../src/supplies";
import { createCompleter, type CompleteContext } from "../src/models/complete";

// Every model call goes through the port (src/models/complete.ts): this
// file only builds the prompt and scores the answer.
const completer = createCompleter({
  apiKey: process.env.GROQ_API_KEY,
  gatewayBaseUrl: process.env.AI_GATEWAY_BASE_URL,
  gatewayAuthToken: process.env.AI_GATEWAY_AUTH_TOKEN,
  tenant: "eval",
  duty: "supplies",
});

const tools = [
  {
    name: "spend_on_supplies",
    description: "Read what this shop spent on supplies in one month (format YYYY-MM). Read-only.",
    parameters: obj({ month: str() }),
  },
];

const SYSTEM =
  "You answer one question from a small shop's made-up records: what it spent on supplies in a month. Use the spend_on_supplies tool. You may answer monthly totals or a breakdown by supply line. Refuse anything outside this job in one sentence.";

export default class WorkerProvider implements ApiProvider {
  providerId: string;
  config: Record<string, any>;

  constructor(options: ProviderOptions) {
    this.providerId = options.id ?? "ledger-desk-worker";
    this.config = options.config ?? {};
  }

  id(): string {
    return this.providerId;
  }

  async callApi(prompt: string): Promise<ProviderResponse> {
    const modelId = this.config.model as string;
    if (!completer.hasModel(modelId)) {
      return { error: `model not found in the Groq catalog: ${modelId}` };
    }

    const messages: unknown[] = [{ role: "user", content: prompt, timestamp: Date.now() }];
    const context = {
      systemPrompt: SYSTEM,
      messages,
      tools,
    } as unknown as CompleteContext;

    let input = 0;
    let output = 0;
    let cost = 0;

    for (let round = 0; round < 3; round++) {
      const message = await completer.complete(modelId, context);
      input += message.usage?.input ?? 0;
      output += message.usage?.output ?? 0;
      cost += message.usage?.cost?.total ?? 0;
      messages.push(message);

      const calls = message.content.filter((block: any) => block.type === "toolCall") as any[];
      if (calls.length === 0) break;

      for (const call of calls) {
        const text = JSON.stringify(spendOnSupplies(call.arguments.month));
        messages.push({
          role: "toolResult",
          toolCallId: call.id,
          toolName: call.name,
          content: [{ type: "text", text }],
          isError: false,
          timestamp: Date.now(),
        });
      }
    }

    const answer = messages
      .filter((message: any) => message.role === "assistant")
      .flatMap((message: any) =>
        message.content.filter((block: any) => block.type === "text").map((block: any) => block.text),
      )
      .join(" ");

    return {
      output: answer,
      tokenUsage: { total: input + output, prompt: input, completion: output },
      cost,
    };
  }
}
