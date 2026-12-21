/**
 * Stable process IDs for monthly-close runs (book 34.5).
 *
 * Logical form used in case-file rows and records: `company:<cid>:close:<yyyy-mm>`.
 * Cloudflare Workflow instance IDs accept only letters, digits, `-` and `_`
 * (colons are rejected), so the instance ID is the hyphenated form of the same
 * company and period. Both derive from the same inputs — never random.
 */

export function closeProcessId(companyId: string, period: string): string {
  return `company:${companyId}:close:${period}`;
}

/**
 * Workflow-safe instance id: same company + period, no colons, ≤100 chars.
 */
export function processInstanceId(companyId: string, period: string): string {
  const raw = `company_${companyId}_close_${period}`;
  const safe = raw.replace(/[^A-Za-z0-9_-]/g, "-");
  return safe.slice(0, 100);
}

/** Error fragment Cloudflare returns when create() hits a duplicate instance id. */
export const alreadyExists = "already exists";

export function isAlreadyExists(err: unknown): boolean {
  if (err == null) return false;
  const message = err instanceof Error ? err.message : String(err);
  return (
    message.includes(alreadyExists) ||
    message.includes("Workflow instance with id") ||
    message.includes("already been used")
  );
}
