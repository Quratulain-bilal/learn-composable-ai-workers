import { DurableObject } from "cloudflare:workers";
import {
  Agent,
  run,
  tool,
  type Model,
  type ModelRequest,
  type ModelResponse,
  type StreamEvent,
} from "@openai/agents";
import { OpenAIChatCompletionsModel } from "@openai/agents-openai";
import { createGroqOpenAIClient } from "../../models/openai-compatible";

function groqChatModel(apiKey: string, modelId = "openai/gpt-oss-20b") {
  return new OpenAIChatCompletionsModel(createGroqOpenAIClient(apiKey), modelId);
}
import { z } from "zod";
import { spendOnSupplies } from "../../supplies";

export interface Env {
  SDK_WORKER: DurableObjectNamespace;
  MODEL_PROVIDER?: string;
  GROQ_API_KEY?: string;
}

const INSTRUCTIONS =
  "You answer one question from a small shop's made-up records: what it spent on supplies in a month. Use the spend_on_supplies tool. Refuse anything outside that job in one sentence.";

const spendTool = tool({
  name: "spend_on_supplies",
  description: "Read what this shop spent on supplies in one month (format YYYY-MM). Read-only.",
  parameters: z.object({ month: z.string() }),
  execute: async ({ month }) => JSON.stringify(spendOnSupplies(month)),
});

function emptyResponse(): ModelResponse {
  return {
    usage: { requests: 1, inputTokens: 0, outputTokens: 0, totalTokens: 0, inputTokensDetails: [], outputTokensDetails: [], requestUsageEntries: [] } as never,
    output: [
      {
        type: "message",
        role: "assistant",
        status: "completed",
        content: [{ type: "output_text", text: "I could not answer." }],
      },
    ],
  };
}

export class ScriptedModel implements Model {
  #queue: ModelResponse[] = [];

  set(responses: ModelResponse[]): void {
    this.#queue = [...responses];
  }

  async getResponse(_request: ModelRequest): Promise<ModelResponse> {
    return this.#queue.shift() ?? emptyResponse();
  }

  async *getStreamedResponse(request: ModelRequest): AsyncIterable<StreamEvent> {
    const response = await this.getResponse(request);
    yield { type: "response_started" } as StreamEvent;
    for (const item of response.output) {
      if (item.type === "message") {
        for (const block of item.content as any[]) {
          if (block.type === "output_text") {
            yield { type: "output_text_delta", delta: block.text } as StreamEvent;
          }
        }
      }
    }
    yield {
      type: "response_done",
      response: {
        id: "scripted",
        usage: response.usage,
        output: response.output,
      },
    } as StreamEvent;
  }
}

export class SdkWorker extends DurableObject<Env> {
  #agent: Agent;
  #scripted: ScriptedModel | undefined;
  #history: any[] | undefined;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    let model: Model;
    if (env.MODEL_PROVIDER === "faux") {
      this.#scripted = new ScriptedModel();
      model = this.#scripted;
    } else {
      model = groqChatModel(env.GROQ_API_KEY ?? "");
    }
    this.#agent = new Agent({
      name: "Supplies worker",
      instructions: INSTRUCTIONS,
      model,
      tools: [spendTool],
    });
  }

  async setFakeResponses(responses: ModelResponse[]): Promise<void> {
    this.#scripted?.set(responses);
  }

  async ask(text: string): Promise<string> {
    const input = this.#history?.length
      ? [...this.#history, { role: "user", content: text }]
      : text;
    const result = await run(this.#agent, input as never);
    this.#history = result.history;
    return typeof result.finalOutput === "string"
      ? result.finalOutput
      : JSON.stringify(result.finalOutput ?? "");
  }

  async restartForTest(): Promise<void> {
    this.#history = undefined;
  }

  useLiveForTest(): void {
    if (!this.env.GROQ_API_KEY) throw new Error("GROQ_API_KEY is not set");
    this.#agent = new Agent({
      name: "Supplies worker",
      instructions: INSTRUCTIONS,
      model: groqChatModel(this.env.GROQ_API_KEY),
      tools: [spendTool],
    });
    this.#history = undefined;
  }
}