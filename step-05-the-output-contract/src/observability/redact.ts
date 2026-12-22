import { ruleFor, type MaskKind, type ObservabilityPolicy } from "../contracts/observability";
import type { TraceSpan } from "../contracts/trace";

/**
 * The redactor: what leaves the worker, attribute by attribute, before export.
 *
 * It is deliberately paranoid in two ways. A rule that says an attribute may
 * not carry content is masked, not trusted. And an attribute the policy does
 * not know at all is dropped when it still looks like a secret or an email -
 * a new field added by a later step must never become a leak by default.
 */

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const SECRET = /\b(?:sk|pk|gsk|napi|xox[abp])[-_][A-Za-z0-9_-]{8,}\b|\bBearer\s+[A-Za-z0-9._-]{8,}\b|\b[A-Fa-f0-9]{32,}\b/;

export function looksLikeSecret(value: string): boolean {
	return SECRET.test(value);
}

export function looksLikeEmail(value: string): boolean {
	return EMAIL.test(value);
}

function maskValue(value: string, mask: MaskKind): string {
	switch (mask) {
		case "none":
			return value;
		case "email":
			return "[email]";
		case "secret":
			return "[secret]";
		case "amount":
			return "[amount]";
		case "person":
			return "[person]";
		case "free-text":
			return "[redacted]";
	}
}

/** One span, with every attribute masked or kept by the policy. */
export function redactSpan(span: TraceSpan, policy: ObservabilityPolicy): TraceSpan {
	const attributes: TraceSpan["attributes"] = {};
	for (const [name, value] of Object.entries(span.attributes)) {
		const rule = ruleFor(policy, name);
		if (!rule) {
			// Unknown to the policy: keep it only if it cannot be a secret or an email.
			if (typeof value === "string" && (looksLikeSecret(value) || looksLikeEmail(value))) continue;
			attributes[name] = value;
			continue;
		}
		if (rule.mayCarryContent) {
			attributes[name] = value;
			continue;
		}
		attributes[name] = maskValue(String(value), rule.mask);
	}
	return { ...span, attributes };
}
