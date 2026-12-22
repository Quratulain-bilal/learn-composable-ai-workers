import { RESULT_SCHEMAS, RunResult, isRegistered } from "../contracts/run-result";

/**
 * `parseResult()`: the one function that reads a runtime's raw output.
 *
 * Every path from a runtime goes through it before anything downstream sees
 * the result. It never guesses: a refusal stays a refusal, a cut-off answer is
 * never repaired, and anything it cannot read becomes `needs_review` (or
 * `failed`) with the raw output kept.
 *
 * The one repair it offers is a *prompt*, not an action: it returns
 * `repairPrompt` for a shape failure only, and the caller may send it back to
 * the same run once. It never re-runs the tools, and it never changes what the
 * result means.
 */

export type RawOutput = {
	text: string;
	/** The runtime's own reason: "stop", "length", "toolUse", ... */
	finishReason?: string;
	/** What a structured-output runtime produced, if anything. */
	structured?: unknown;
	/** The runtime's own failure, e.g. "error_max_structured_output_retries". */
	runtimeError?: string;
};

export type ParseContext = {
	role: string;
	/** The schema id the manifest names: name@version. */
	schemaId: string;
};

export type ParseOutcome = {
	result: RunResult;
	/** The raw output, kept with the case. */
	raw: string;
	/** The one repair prompt, when the failure is shape and nothing else. */
	repairPrompt: string | null;
	/** Set when this outcome came from a repair: the raw output it replaced. */
	repairedFrom?: string;
};

const CUT_OFF = /^(length|max_tokens|max_output_tokens)$/i;

const REFUSAL =
	/\b(i can(?:'|no)t|i cannot|i won(?:'|no)t|i am not able|i'm not able|unable to|not allowed to|i must refuse|out of scope)\b/i;

const base = (ctx: ParseContext) => ({ role: ctx.role, schema: ctx.schemaId });

function repairPromptFor(ctx: ParseContext, raw: string): string {
	return [
		`Your last answer did not fit ${ctx.schemaId}.`,
		"Reply with one JSON object in exactly that shape and nothing else: no prose, no code fence.",
		"Keep the same meaning: if you were refusing or could not finish, say that in the result.",
		`Your last answer was:\n${raw.slice(0, 2000)}`,
	].join("\n");
}

/** The first {...} block in a text, balanced, or null. */
function firstJsonObject(text: string): string | null {
	const start = text.indexOf("{");
	if (start < 0) return null;
	let depth = 0;
	let inString = false;
	let escaped = false;
	for (let i = start; i < text.length; i++) {
		const ch = text[i]!;
		if (inString) {
			if (escaped) escaped = false;
			else if (ch === "\\") escaped = true;
			else if (ch === '"') inString = false;
			continue;
		}
		if (ch === '"') inString = true;
		else if (ch === "{") depth++;
		else if (ch === "}") {
			depth--;
			if (depth === 0) return text.slice(start, i + 1);
		}
	}
	return null;
}

function read(value: unknown, ctx: ParseContext, raw: string): ParseOutcome {
	const parsed = RunResult.safeParse(value);
	if (parsed.success) {
		const result = parsed.data;
		// A low self-reported confidence may only make the worker more careful.
		if (result.status === "completed" && result.confidence !== undefined && result.confidence < 0.5) {
			return {
				result: { ...base(ctx), status: "needs_review", why: "unsure", reason: `the worker reported low confidence (${result.confidence})`, raw },
				raw,
				repairPrompt: null,
			};
		}
		return { result, raw, repairPrompt: null };
	}
	const reason = parsed.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).slice(0, 3).join("; ");
	return {
		result: { ...base(ctx), status: "needs_review", why: "invalid", reason, raw },
		raw,
		repairPrompt: repairPromptFor(ctx, raw),
	};
}

export function parseResult(output: RawOutput, ctx: ParseContext, previous?: ParseOutcome): ParseOutcome {
	// A repair is allowed at most once, and only of a shape failure. A refusal,
	// a cut-off, or anything already repaired is never repaired again - that is
	// how a repair could otherwise talk a refusal into an approval.
	if (previous) {
		const once = previous.repairedFrom === undefined;
		const shapeOnly = previous.result.status === "needs_review" && previous.repairPrompt !== null;
		if (!once || !shapeOnly) {
			return {
				result: {
					...base(ctx),
					status: "needs_review",
					why: "invalid",
					reason: "a repair is allowed once, and only for a shape failure",
					raw: previous.raw,
				},
				raw: previous.raw,
				repairPrompt: null,
				repairedFrom: previous.raw,
			};
		}
	}
	if (!isRegistered(ctx.schemaId)) {
		const raw = output.text;
		return {
			result: { ...base(ctx), status: "failed", reason: `the manifest names an output schema that is not registered: ${ctx.schemaId}`, raw },
			raw,
			repairPrompt: null,
		};
	}
	void RESULT_SCHEMAS;
	// Every path out of a repair carries the raw it replaced, and offers no second repair.
	const done = (o: ParseOutcome): ParseOutcome => (previous ? { ...o, repairPrompt: null, repairedFrom: previous.raw } : o);

	const raw = output.structured !== undefined ? JSON.stringify(output.structured) : output.text;

	// The runtime's own structured-output failure, in plain words.
	if (output.runtimeError) {
		return done({
			result: {
				...base(ctx),
				status: "needs_review",
				why: "invalid",
				reason: `the runtime could not produce structured output: ${output.runtimeError}`,
				raw,
			},
			raw,
			repairPrompt: null,
		});
	}

	// A cut-off answer is never repaired: the rest of it does not exist.
	if (output.finishReason && CUT_OFF.test(output.finishReason)) {
		return done({
			result: { ...base(ctx), status: "needs_review", why: "cut-off", 			reason: `the answer was cut off (${output.finishReason})`, raw },
			raw,
			repairPrompt: null,
		});
	}

	if (output.structured !== undefined) return done(read(output.structured, ctx, raw));

	const text = output.text.trim();

	// Plain JSON, then JSON in prose.
	try {
		return done(read(JSON.parse(text), ctx, raw));
	} catch {
		const block = firstJsonObject(text);
		if (block) {
			try {
				return done(read(JSON.parse(block), ctx, raw));
			} catch {
				// fall through
			}
		}
	}

	// A refusal is a result, not a failure to parse - and it is not repaired.
	if (REFUSAL.test(text)) {
		return {
			result: { ...base(ctx), status: "refused", code: "policy", reason: text.slice(0, 300) },
			raw,
			repairPrompt: null,
		};
	}

	return done({
		result: { ...base(ctx), status: "needs_review", why: "invalid", reason: "the answer was not a JSON result", raw },
		raw,
		repairPrompt: repairPromptFor(ctx, raw),
	});
}

/** The registry's own JSON Schema, for a runtime that wants one. */
export { jsonSchemaOf } from "../contracts/run-result";
