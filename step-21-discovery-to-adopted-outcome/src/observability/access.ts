import type { ObservabilityPolicy } from "../contracts/observability";

/**
 * Who may read a trace.
 *
 * A company member reads only their own company's traces. An operator or
 * support role reads across companies, and that read is always logged - the
 * policy says so, and `readTrace` in ./store.ts is the only way in.
 */

export type Reader = {
	role: "company-member" | "operator" | "support";
	/** For a company member, the company from verified identity. */
	companyId: string;
};

/** True when this reader may read a trace of `traceCompanyId`. */
export function mayRead(policy: ObservabilityPolicy, reader: Reader, traceCompanyId: string): boolean {
	const rule = policy.readers.find((r) => r.role === reader.role);
	if (!rule) return false;
	if (rule.scope === "own-company") return reader.companyId === traceCompanyId;
	// named-companies: allowed across companies; the caller must log the read.
	return true;
}

/** True when reading this trace must write an access record. */
export function readMustBeLogged(policy: ObservabilityPolicy, reader: Reader): boolean {
	return policy.readers.find((r) => r.role === reader.role)?.everyReadLogged ?? true;
}
