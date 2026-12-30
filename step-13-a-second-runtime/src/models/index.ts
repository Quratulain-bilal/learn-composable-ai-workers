import { fauxProvider } from "@earendil-works/pi-ai";
import { createModels } from "@earendil-works/pi-ai/models";
import { groqProvider } from "@earendil-works/pi-ai/providers/groq";

// The model port: the only code that talks to a model.
// Nothing outside this folder may import a model client (see ARCHITECTURE.md).

export interface ModelSettings {
  MODEL_PROVIDER?: string;
  PI_MODEL_ID?: string;
  GROQ_API_KEY?: string;
}

export type Faux = ReturnType<typeof fauxProvider>;
export type Models = ReturnType<typeof createModels>;

export interface ModelAccess {
  models: Models;
  model: { provider: string; modelId: string };
  faux?: Faux;
}

// The provider resolves its key from a credential store (or the environment).
// In Workers the environment lookup is not reliable, so the binding's key is
// handed over explicitly. The value never leaves this module.
function apiKeyStore(key: string) {
  const credential = { type: "api_key", key };
  return {
    read: async (providerId: string) => (providerId === "groq" ? credential : undefined),
    list: async () => [{ providerId: "groq", type: "api_key" }],
    modify: async (providerId: string, fn: (current: unknown) => unknown) =>
      fn(providerId === "groq" ? credential : undefined),
    delete: async () => {},
  };
}

/** One provider for now (step 3 adds the second); the faux provider in tests. */
export function createModelAccess(settings: ModelSettings, existingFaux?: Faux): ModelAccess {
  const models = settings.GROQ_API_KEY
    ? createModels({ credentials: apiKeyStore(settings.GROQ_API_KEY) as never })
    : createModels();
  if (settings.MODEL_PROVIDER === "faux") {
    const faux = existingFaux ?? fauxProvider();
    models.setProvider(faux.provider);
    const model = faux.getModel();
    return { models, model: { provider: model.provider, modelId: model.id }, faux };
  }
  models.setProvider(groqProvider());
  return {
    models,
    model: { provider: "groq", modelId: settings.PI_MODEL_ID ?? "openai/gpt-oss-120b" },
  };
}
