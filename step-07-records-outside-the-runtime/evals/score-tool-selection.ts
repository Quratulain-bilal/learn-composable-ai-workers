/**
 * Tool-selection eval (step 21): twenty customer requests, each with the
 * tool that should be chosen. Scores the model's first tool call against
 * the expected name. Run: npx tsx evals/score-tool-selection.ts
 * (or node --experimental-strip-types on Node 24).
 *
 * Uses the same Groq path as evals/worker-provider.ts. Requires GROQ_API_KEY
 * in the environment (never committed).
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { obj, opt, str } from "@earendil-works/pi-schema";
import { TOOL_REGISTRY } from "../src/tools";
import { createCompleter, type CompleteContext, type CompleteMessage } from "../src/models/complete";

interface Case {
  id: number;
  request: string;
  expectedTool: string;
  note?: string;
}

const here = dirname(fileURLToPath(import.meta.url));
const raw = readFileSync(join(here, "tool-selection.jsonl"), "utf8");
const cases: Case[] = raw
  .split("\n")
  .filter((l) => l.trim())
  .map((l) => JSON.parse(l) as Case);

// Every model call goes through the port (src/models/complete.ts).
const completer = createCompleter({
  apiKey: process.env.GROQ_API_KEY,
  gatewayBaseUrl: process.env.AI_GATEWAY_BASE_URL,
  gatewayAuthToken: process.env.AI_GATEWAY_AUTH_TOKEN,
  tenant: "eval",
  duty: "tool-selection",
});

const tools = Object.values(TOOL_REGISTRY).map((t) => ({
  name: t.name,
  description: t.description,
  parameters: zodToPi(t),
}));

function zodToPi(tool: (typeof TOOL_REGISTRY)[keyof typeof TOOL_REGISTRY]): ReturnType<typeof obj> {
  // Map our Zod input shapes to pi-schema loosely: every field optional string
  // so the model always emits a tool call for selection scoring (partial args
  // are fine — the real required-arg validation lives in the product).
  const shape = (tool.input as { shape?: Record<string, unknown> }).shape ?? {};
  const fields: Record<string, ReturnType<typeof opt>> = {};
  for (const [k] of Object.entries(shape)) {
    fields[k] = opt(str());
  }
  return obj(fields);
}

const SYSTEM =
  "You are Ledger Desk's MCP connector. " +
  "For every user message, call exactly one tool if any tool description matches. " +
  "Always emit a tool call when a tool matches — even if some arguments are missing: " +
  "omit missing fields or use empty strings; never reply in prose asking for more details instead of calling. " +
  "Only use plain text with no tool call for pure chit-chat (greetings, thanks, jokes). " +
  "Never invent company or user IDs. " +
  "Never approve or post unless the user clearly asks and the role allows it.";

async function completeWithRetry(
  modelId: string,
  context: CompleteContext,
): Promise<CompleteMessage> {
  let last: CompleteMessage | undefined;
  for (let i = 0; i < 8; i++) {
    try {
      const message = await completer.complete(modelId, context);
      const err = String((message as { errorMessage?: string }).errorMessage ?? "");
      if (message.stopReason !== "error") return message;
      last = message;
      // 429 TPM on Groq: wait the suggested window (or a growing backoff).
      const waitMatch = /try again in ([\d.]+)s/.exec(err);
      const waitSec = waitMatch ? Number(waitMatch[1]) + 0.5 : Math.min(30, 2 * (i + 1));
      if (i < 7) await new Promise((r) => setTimeout(r, waitSec * 1000));
    } catch (err) {
      last = undefined;
      if (i < 7) await new Promise((r) => setTimeout(r, Math.min(30, 2 * (i + 1)) * 1000));
      else throw err;
    }
  }
  return last as CompleteMessage;
}

async function main(): Promise<void> {
  const modelId = process.env.LEDGER_EVAL_MODEL ?? "openai/gpt-oss-120b";
  if (!completer.hasModel(modelId)) {
    console.error(`model not found: ${modelId}`);
    process.exit(1);
  }

  let hits = 0;
  const misses: Array<{ id: number; request: string; expected: string; got: string }> = [];

  for (const c of cases) {
    const context: Record<string, unknown> = {
      systemPrompt: SYSTEM,
      messages: [{ role: "user", content: c.request, timestamp: Date.now() }],
      tools,
    };
    let chosen = "NONE";
    let lastStop = "";
    let lastErr = "";
    // Two attempts: small models sometimes answer in prose first.
    for (let attempt = 0; attempt < 2 && chosen === "NONE"; attempt++) {
      if (attempt > 0) {
        context.messages = [
          { role: "user", content: c.request, timestamp: Date.now() },
        ];
        await new Promise((r) => setTimeout(r, 500));
      }
      for (let round = 0; round < 3; round++) {
        let message: CompleteMessage;
        try {
          message = await completeWithRetry(modelId, context as unknown as CompleteContext);
        } catch (err) {
          lastErr = err instanceof Error ? err.message : String(err);
          break;
        }
        lastStop = String(message.stopReason ?? "");
        lastErr = String((message as { errorMessage?: string }).errorMessage ?? "");
        const content = Array.isArray(message.content) ? message.content : [];
        context.messages = (context.messages as unknown[]).concat([message]);
        const calls = (content as Array<{ type: string; name?: string }>).filter(
          (b) => b.type === "toolCall",
        );
        if (calls.length === 0) break;
        const first = calls[0];
        if (first?.name) {
          chosen = first.name;
          break;
        }
        for (const call of calls) {
          (context.messages as unknown[]).push({
            role: "toolResult",
            toolCallId: (call as { id?: string }).id,
            toolName: call.name,
            content: [{ type: "text", text: "{}" }],
            isError: false,
            timestamp: Date.now(),
          });
        }
      }
    }
    const ok = chosen === c.expectedTool;
    if (ok) hits += 1;
    else misses.push({ id: c.id, request: c.request, expected: c.expectedTool, got: chosen });
    const diag = !ok && (lastErr || lastStop)
      ? ` [stop=${lastStop}${lastErr ? ` err=${lastErr.slice(0, 120)}` : ""}]`
      : "";
    console.log(`${ok ? "HIT " : "MISS"} #${c.id} expected=${c.expectedTool} got=${chosen}${diag}`);
  }

  console.log(`\nScore: ${hits}/${cases.length}`);
  if (misses.length > 0) {
    console.log("Misses (propose a description change for each):");
    for (const m of misses) {
      console.log(`  #${m.id} "${m.request}" → got ${m.got}, expected ${m.expected}`);
    }
  }
  process.exit(hits >= 18 ? 0 : 2);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
