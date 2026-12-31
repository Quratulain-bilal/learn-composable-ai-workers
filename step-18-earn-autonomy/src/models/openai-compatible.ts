import OpenAI from "openai";

// Groq speaks the OpenAI-compatible API. The client is built here, in the
// model port, never in the worker or runtime code (rail 2).
export function createGroqOpenAIClient(apiKey: string) {
  return new OpenAI({ apiKey, baseURL: "https://api.groq.com/openai/v1" });
}

// OpenAI's own API for comparison scripts (blind-sample system-one).
// The client is built here, in the model port; scripts import this factory
// and never import OpenAI themselves (rail 2).
export function createOpenAIClient(apiKey: string) {
	return new OpenAI({ apiKey });
}