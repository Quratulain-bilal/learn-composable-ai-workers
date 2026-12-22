/**
 * Privacy module (step 31, the fixed-format slice): the one place that finds
 * personal data in text, masks it, and restores it only where code needs it.
 *
 * This is the rules half of the layer, not the whole layer: the model-based
 * filter (OpenAI Privacy Filter in a Container) is not built here. The rules
 * cover the fixed formats (email, phone, national ID, bank account, secrets).
 * It fails closed: when detection cannot run, the caller gets a refusal, never
 * the raw text.
 */

export type PiiLabel =
  | "private_person"
  | "private_address"
  | "private_email"
  | "private_phone"
  | "private_url"
  | "private_date"
  | "private_id"
  | "account_number"
  | "secret";

export interface PiiSpan {
  label: PiiLabel;
  start: number;
  end: number;
  value: string;
}

export type FlowAction = "pass" | "mask" | "mask_and_restore" | "refuse";

export interface FlowPolicy {
  flow: string;
  action: FlowAction;
  /** Model labels this flow keeps unmasked - a measured choice, not a guess. */
  keepLabels?: PiiLabel[];
}

/** The rules for fixed formats. Each match becomes one labelled span. */
const RULES: ReadonlyArray<{ label: PiiLabel; pattern: RegExp }> = [
  { label: "private_email", pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
  {
    label: "private_phone",
    pattern: /(?:\+92[\s-]?3\d{2}[\s-]?\d{7}|\b0?3\d{2}[\s-]?\d{7}\b|\+\d{1,3}[\s-]?\d{2,4}[\s-]?\d{3,4}[\s-]?\d{3,4})/g,
  },
  { label: "private_id", pattern: /\b\d{5}-\d{7}-\d\b/g },
  { label: "account_number", pattern: /\b\d{4}-\d{4}-\d{4}\b|\b\d{10,16}\b/g },
  { label: "secret", pattern: /\b(?:sk|pk|whsec|ghp)_[A-Za-z0-9_-]{10,}\b/g },
];

/**
 * Find personal spans in text, in order, overlapping matches merged.
 * Throws when the text is not a string: callers must fail closed.
 */
export function detect(text: string): PiiSpan[] {
  if (typeof text !== "string") throw new Error("privacy: detect needs text");
  const found: PiiSpan[] = [];
  for (const rule of RULES) {
    rule.pattern.lastIndex = 0;
    for (const match of text.matchAll(rule.pattern)) {
      const start = match.index ?? 0;
      found.push({ label: rule.label, start, end: start + match[0].length, value: match[0] });
    }
  }
  found.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged: PiiSpan[] = [];
  for (const span of found) {
    const last = merged[merged.length - 1];
    if (last && span.start < last.end) {
      if (span.end > last.end) last.end = span.end;
      continue;
    }
    merged.push({ ...span });
  }
  return merged;
}

const labelTag = (label: PiiLabel): string => `[${label.toUpperCase()}]`;

/** Replace each span with its label tag. */
export function mask(text: string, spans: PiiSpan[]): string {
  let out = "";
  let at = 0;
  for (const span of spans) {
    out += text.slice(at, span.start) + labelTag(span.label);
    at = span.end;
  }
  return out + text.slice(at);
}

/**
 * Placeholder mapping is personal data: it is stored per company and never
 * shared across companies. In production this is a Neon table under
 * row-level security; this is the test/local store behind the same shape.
 */
export interface PlaceholderStore {
  put(companyId: string, placeholder: string, value: string): Promise<void>;
  get(companyId: string, placeholder: string): Promise<string | null>;
}

export class MemoryPlaceholderStore implements PlaceholderStore {
  private readonly rows = new Map<string, string>();

  async put(companyId: string, placeholder: string, value: string): Promise<void> {
    this.rows.set(companyId + " " + placeholder, value);
  }

  async get(companyId: string, placeholder: string): Promise<string | null> {
    return this.rows.get(companyId + " " + placeholder) ?? null;
  }
}

export interface MaskedText {
  text: string;
  placeholders: string[];
}

/**
 * Replace each span with a numbered placeholder and keep the mapping in the
 * company-scoped store. The same value reuses the same placeholder.
 */
export async function maskAndRestore(
  text: string,
  spans: PiiSpan[],
  store: PlaceholderStore,
  companyId: string,
): Promise<MaskedText> {
  const byValue = new Map<string, string>();
  const counters = new Map<PiiLabel, number>();
  const placeholders: string[] = [];
  let out = "";
  let at = 0;
  for (const span of spans) {
    let placeholder = byValue.get(span.value);
    if (!placeholder) {
      const n = (counters.get(span.label) ?? 0) + 1;
      counters.set(span.label, n);
      placeholder = `[${span.label.toUpperCase()}_${n}]`;
      byValue.set(span.value, placeholder);
      placeholders.push(placeholder);
      await store.put(companyId, placeholder, span.value);
    }
    out += text.slice(at, span.start) + placeholder;
    at = span.end;
  }
  return { text: out + text.slice(at), placeholders };
}

/** Put real values back where code needs them, from this company's mapping only. */
export async function restore(
  masked: string,
  store: PlaceholderStore,
  companyId: string,
): Promise<string> {
  const parts: string[] = [];
  let at = 0;
  for (const match of masked.matchAll(/\[[A-Z_]+_\d+\]/g)) {
    const start = match.index ?? 0;
    parts.push(masked.slice(at, start));
    parts.push((await store.get(companyId, match[0])) ?? match[0]);
    at = start + match[0].length;
  }
  parts.push(masked.slice(at));
  return parts.join("");
}

export type FlowResult =
  | { ok: true; text: string; action: FlowAction }
  | { ok: false; reason: string; action: FlowAction };

/**
 * Apply one flow's action. When detection fails, the result is a refusal:
 * the raw text is never returned in its place.
 */
export async function applyFlow(
  flow: FlowPolicy,
  text: string,
  store: PlaceholderStore,
  companyId: string,
): Promise<FlowResult> {
  if (flow.action === "pass") return { ok: true, text, action: "pass" };
  if (flow.action === "refuse") {
    return { ok: false, reason: `flow ${flow.flow} refuses text`, action: "refuse" };
  }
  try {
    const spans = detect(text);
    if (flow.action === "mask_and_restore") {
      const masked = await maskAndRestore(text, spans, store, companyId);
      return { ok: true, text: masked.text, action: "mask_and_restore" };
    }
    return { ok: true, text: mask(text, spans), action: "mask" };
  } catch (error) {
    return {
      ok: false,
      reason: `detection failed, refusing (${error instanceof Error ? error.message : String(error)})`,
      action: flow.action,
    };
  }
}

/**
 * Merge the fixed-format rules' spans with the model's, keeping order and
 * never overlapping. On an overlap the span that starts first (a rule, on
 * ties) wins and the merged span extends to the later end; the value is
 * re-sliced from the text so a merged span still carries the real string.
 */
export function mergeSpans(text: string, rules: PiiSpan[], model: PiiSpan[]): PiiSpan[] {
  const all = [...rules, ...model].sort((a, b) => a.start - b.start || b.end - a.end);
  const merged: PiiSpan[] = [];
  for (const span of all) {
    const last = merged[merged.length - 1];
    if (last && span.start < last.end) {
      if (span.end > last.end) {
        last.end = span.end;
        last.value = text.slice(last.start, last.end);
      }
      continue;
    }
    merged.push({ ...span, value: text.slice(span.start, span.end) });
  }
  return merged;
}

/**
 * Apply a flow's action with both detectors: the rules, and the model filter
 * when one is available. When the filter throws, the flow fails closed with a
 * refusal - the text is never returned unfiltered in its place.
 */
export async function applyFlowWithModel(
  flow: FlowPolicy,
  text: string,
  store: PlaceholderStore,
  companyId: string,
  filter: { detect(text: string): Promise<PiiSpan[]> } | null,
): Promise<FlowResult> {
  if (flow.action === "pass") return { ok: true, text, action: "pass" };
  if (flow.action === "refuse") {
    return { ok: false, reason: `flow ${flow.flow} refuses text`, action: "refuse" };
  }
  try {
    const modelSpans = filter
      ? (await filter.detect(text))
          .filter((s) => s.start >= 0 && s.end > s.start)
          .filter((s) => !flow.keepLabels?.includes(s.label))
      : [];
    const spans = mergeSpans(text, detect(text), modelSpans);
    if (flow.action === "mask_and_restore") {
      const masked = await maskAndRestore(text, spans, store, companyId);
      return { ok: true, text: masked.text, action: "mask_and_restore" };
    }
    return { ok: true, text: mask(text, spans), action: "mask" };
  } catch (error) {
    return {
      ok: false,
      reason: `detection failed, refusing (${error instanceof Error ? error.message : String(error)})`,
      action: flow.action,
    };
  }
}
