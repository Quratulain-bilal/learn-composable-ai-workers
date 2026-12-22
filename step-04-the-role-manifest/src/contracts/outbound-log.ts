import { z } from "zod";

// The outbound request log (rail 8): a row for every request that leaves for
// a model provider, written by the port alone before the request goes and
// completed when it returns, so a crash still leaves a trace. Money is an
// integer in micro-USD as a string: money never floats.

export const OutboundModelRequest = z.object({
	/** The port's request ID; the same value the duty run carries. */
	requestId: z.string().min(1),
	/** The tenant envelope: from identity, never from model input. */
	tenant: z.string().min(1),
	duty: z.string().min(1),
	provider: z.enum(["workers-ai", "groq", "openai"]),
	modelId: z.string().min(1),
	/**
	 * sent: written before the request left.
	 * completed: the provider answered (pass or schema refusal).
	 * timeout / error: the call did not finish.
	 * unqualified: no request left; the model may not run this duty.
	 */
	status: z.enum(["sent", "completed", "timeout", "error", "unqualified"]),
	tokensIn: z.number().int().nonnegative(),
	tokensOut: z.number().int().nonnegative(),
	/** Variable cost of this call in micro-USD, from the dated catalog prices. */
	costMicroUsd: z.string().regex(/^\d+$/),
	startedAt: z.string().min(1),
	finishedAt: z.string().min(1).optional(),
	error: z.string().min(1).optional(),
});

export type OutboundModelRequest = z.infer<typeof OutboundModelRequest>;

/** The row as it is written before the request leaves. */
export const OutboundOpen = OutboundModelRequest.omit({
	status: true,
	tokensIn: true,
	tokensOut: true,
	costMicroUsd: true,
	finishedAt: true,
	error: true,
}).extend({
	status: z.literal("sent"),
	tokensIn: z.literal(0),
	tokensOut: z.literal(0),
	costMicroUsd: z.literal("0"),
});

export type OutboundOpen = z.infer<typeof OutboundOpen>;
