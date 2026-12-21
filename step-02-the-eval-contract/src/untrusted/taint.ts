/**
 * Taint at the model boundary (step 12): untrusted text is a type, not a
 * habit. A call that carries a tool set may only receive code-validated
 * typed values; a call that reads untrusted text carries no tools. The prompt
 * builder is the one chokepoint, and it refuses the wrong combination.
 */

declare const TAINT: unique symbol;

export interface Untrusted<T> {
  readonly [TAINT]: true;
  readonly value: T;
}

/** Only wrappers made here count as tainted - the mark is not a shape to fake. */
const wrappers = new WeakSet<object>();

export function untrusted<T>(value: T): Untrusted<T> {
  const wrapper = { value } as Untrusted<T>;
  wrappers.add(wrapper);
  return wrapper;
}

export function isUntrusted(value: unknown): value is Untrusted<unknown> {
  return typeof value === "object" && value !== null && wrappers.has(value);
}

export interface ModelCall {
  /** The tool names this call may use; empty is the reader call. */
  readonly toolSet: readonly string[];
  readonly context: ReadonlyArray<string | Untrusted<string>>;
}

/**
 * The chokepoint: a tool-bearing call never sees a tainted segment, and a
 * tainted call has no tools at all. Anything else throws.
 */
export function assertCallAllowed(call: ModelCall): void {
  const hasTainted = call.context.some(isUntrusted);
  if (hasTainted && call.toolSet.length > 0) {
    throw new Error(
      "a call that reads untrusted text must carry no tools - the model may propose fields, never act",
    );
  }
}

/** The only reader call: untrusted text in, no tools, schema-constrained fields out. */
export function readerCall(untrustedTexts: readonly Untrusted<string>[]): ModelCall {
  const call: ModelCall = { toolSet: [], context: untrustedTexts };
  assertCallAllowed(call);
  return call;
}

/** An action-bearing call: validated typed values only, never a tainted one. */
export function actionCall(input: {
  tools: readonly string[];
  typedValues: ReadonlyArray<string | number | boolean>;
}): ModelCall {
  if (input.tools.length === 0) throw new Error("an action call needs at least one tool");
  const call: ModelCall = { toolSet: input.tools, context: input.typedValues.map(String) };
  assertCallAllowed(call);
  return call;
}
