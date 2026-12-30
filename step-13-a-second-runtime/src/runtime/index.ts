import type { RoleManifest } from "../contracts/role-manifest";
import type { RuntimeAdapter } from "../contracts/runtime-port";
import { PiDurableRuntimeAdapter, type TaskWaitStore } from "./pi-durable/adapter";
import { OpenAIAgentsRuntimeAdapter } from "./openai-agents/adapter";

export type { RuntimeAdapter } from "../contracts/runtime-port";
export { PiDurableRuntimeAdapter } from "./pi-durable/adapter";
export { OpenAIAgentsRuntimeAdapter } from "./openai-agents/adapter";

/**
 * One function that picks the runtime adapter from the manifest.
 * Everything that starts/wakes a run calls this (no direct runtime imports).
 */
export function adapterFor(manifest: RoleManifest, deps: { taskStore: TaskWaitStore; now?: () => string; execute?: any }): RuntimeAdapter {
  switch (manifest.runtimeAdapter) {
    case "pi-durable":
      return new PiDurableRuntimeAdapter(deps);
    case "openai-agents":
    case "openai":
      return new OpenAIAgentsRuntimeAdapter(deps);
    default:
      throw new Error(`no runtime adapter for ${manifest.runtimeAdapter}`);
  }
}
