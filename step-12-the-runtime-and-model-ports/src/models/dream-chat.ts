// The dream workflow's model calls live here, in the model port (rail 2).
// The workflow imports this helper; it never fetches a provider itself.

export type GroqEnv = { GROQ_API_KEY?: string };

export async function groqChat(
	env: GroqEnv,
	model: string,
	system: string,
	user: string,
): Promise<string> {
	if (!env.GROQ_API_KEY) throw new Error("GROQ_API_KEY is not set");
	const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
		method: "POST",
		headers: {
			authorization: "Bearer " + env.GROQ_API_KEY,
			"content-type": "application/json",
		},
		body: JSON.stringify({
			model,
			messages: [
				{ role: "system", content: system },
				{ role: "user", content: user },
			],
			temperature: 0,
		}),
	});
	if (!res.ok) throw new Error("groq " + res.status + ": " + (await res.text()).slice(0, 200));
	const data = (await res.json()) as {
		choices?: Array<{ message?: { content?: string } }>;
	};
	return data.choices?.[0]?.message?.content ?? "";
}
