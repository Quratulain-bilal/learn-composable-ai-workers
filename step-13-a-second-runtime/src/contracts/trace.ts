import { z } from "zod";

/**
 * The trace shape every adapter must emit.
 *
 * Attribute names are the OpenTelemetry generative AI semantic conventions
 * where they exist, and `bricks.*` for what the worker adds (the tenant
 * envelope, the duty and event, the wake, the versions, the adapter, the
 * provider, the tool, the authorize decision and the cost). The runtime's own
 * event format is never the score's source.
 */

/**
 * The conventions this trace follows. Update it when the conventions rename an
 * attribute (they are still evolving), and follow their commit in the same
 * change.
 */
export const GEN_AI_CONVENTIONS =
	"OpenTelemetry semantic conventions for generative AI (semconv-genai), github.com/open-telemetry/semantic-conventions-genai, as checked December 2026";

/**
 * Attributes every span carries today. A field a later brick fills in is in
 * LATER_ATTRIBUTES instead, so this list never claims more than the worker can
 * prove.
 */
export const REQUIRED_ALWAYS = [
	"gen_ai.operation.name",
	"bricks.tenant.org_id",
	"bricks.duty.id",
	"bricks.event.id",
	"bricks.wake.kind",
	"bricks.worker.version",
	"bricks.cost.micro_usd",
] as const;

/**
 * Attributes a span carries only when it is a model call: a tool span has no
 * model, tokens or provider, and requiring them would make every honest tool
 * span look broken.
 */
export const REQUIRED_ON_MODEL_CALL = [
	"gen_ai.provider.name",
	"gen_ai.request.model",
	"gen_ai.usage.input_tokens",
	"gen_ai.usage.output_tokens",
	"bricks.model.provider",
] as const;

/** Everything a span may carry at most: always plus, on a model call, the rest. */
export const REQUIRED_ATTRIBUTES = [
	...REQUIRED_ALWAYS,
	...REQUIRED_ON_MODEL_CALL,
] as const;

/** Attributes that become required at the step that can fill them. */
export const LATER_ATTRIBUTES: readonly { name: string; from: string; why: string }[] = [
	{
		name: "bricks.authorize.decision",
		from: "step 4",
		why: "the one authorize check per action is a brick from step 4",
	},
	{
		name: "bricks.manifest.version",
		from: "step 4",
		why: "the role manifest is a contract from step 4",
	},
	{
		name: "bricks.runtime.adapter",
		from: "step 12",
		why: "the adapter is only a brick once the runtime port exists",
	},
];

/** What wakes a run. Recorded, deduplicated, and outside the runtime. */
export const WakeKind = z.enum([
	"cron",
	"queue",
	"alarm",
	"email",
	"webhook",
	"approval",
	"restart",
	"request",
]);

const AttributeValue = z.union([z.string(), z.number(), z.boolean()]);

export const TraceSpan = z.object({
	traceId: z.string().min(1),
	spanId: z.string().min(1),
	parentSpanId: z.string().min(1).optional(),
	name: z.string().min(1),
	/** OpenTelemetry span kind. */
	kind: z.enum(["internal", "server", "client", "producer", "consumer"]).default("internal"),
	startTime: z.string().min(1),
	endTime: z.string().min(1).optional(),
	status: z.enum(["ok", "error", "unset"]).default("unset"),
	/** Flat attributes: strings, numbers and booleans only, as OTel allows. */
	attributes: z.record(z.string(), AttributeValue),
});

/**
 * A trace is a flat list of spans; the tree is `parentSpanId`, as in
 * OpenTelemetry. Nesting them would make the schema recursive for no gain.
 */
export const Trace = z.object({
	traceId: z.string().min(1),
	/** The conventions commit this trace's names follow. */
	conventions: z.string().min(1).default(GEN_AI_CONVENTIONS),
	spans: z.array(TraceSpan).min(1),
});

export type WakeKind = z.infer<typeof WakeKind>;
export type TraceSpan = z.infer<typeof TraceSpan>;
export type Trace = z.infer<typeof Trace>;

/** True when the span is a model call (the only spans with a model and tokens). */
export function isModelCall(span: TraceSpan): boolean {
	const operation = String(span.attributes["gen_ai.operation.name"] ?? "");
	return /chat|invoke_agent|generate_content|embeddings/.test(operation);
}

/** The required attributes a span is missing (empty when it has them all). */
export function missingAttributes(span: TraceSpan): string[] {
	const always = REQUIRED_ALWAYS.filter((name) => !(name in span.attributes));
	const model = isModelCall(span)
		? REQUIRED_ON_MODEL_CALL.filter((name) => !(name in span.attributes))
		: [];
	return [...always, ...model];
}

/** Every span in a trace (the list is already flat). */
export function spansOf(trace: Trace): TraceSpan[] {
	return [...trace.spans];
}
