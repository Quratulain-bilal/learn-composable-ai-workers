import { OpenAIChatCompletionsModel } from "@openai/agents-openai";
import OpenAI from "openai";

// Groq speaks the OpenAI-compatible API. The client and the model are built
// here, in the model port, never in the worker code.
export function groqChatModel(apiKey: string, modelId = "openai/gpt-oss-20b") {
  const client = new OpenAI({ apiKey, baseURL: "https://api.groq.com/openai/v1" });
  return new OpenAIChatCompletionsModel(client, modelId);
}

// OpenAI's own API for comparison scripts (blind-sample system-one).
// The client is built here, in the model port; scripts import this factory
// and never import OpenAI themselves (rail 2).
export function createOpenAIClient(apiKey: string) {
	return new OpenAI({ apiKey });
}