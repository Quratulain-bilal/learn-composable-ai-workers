// Eval harness chat for edge-case recording: the call lives in the model
// port (rail 2). record.ts imports this; it never fetches a provider.
import { readFileSync } from "node:fs";

export function readGroqKey(): string {
	const text = readFileSync(new URL("../../.dev.vars", import.meta.url), "utf8");
	for (const line of text.split(/\r?\n/)) {
		const m = /^GROQ_API_KEY=(.+)$/.exec(line.trim());
		if (m) return m[1]!.trim();
	}
	throw new Error("GROQ_API_KEY is not in .dev.vars");
}

export async function chat(model: string, system: string, user: string): Promise<string> {
	const key = readGroqKey();
	for (let attempt = 0; attempt < 4; attempt += 1) {
		const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
			method: "POST",
			headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
			body: JSON.stringify({
				model,
				temperature: 0,
				max_tokens: 500,
				messages: [
					{ role: "system", content: system },
					{ role: "user", content: user },
				],
			}),
		});
		if (res.status === 429) {
			await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
			continue;
		}
		if (!res.ok) throw new Error(`model ${model} failed: ${res.status} ${await res.text()}`);
		const body = (await res.json()) as { choices: Array<{ message: { content: string } }> };
		return body.choices[0]!.message.content.trim();
	}
	throw new Error(`model ${model} stayed rate limited`);
}
