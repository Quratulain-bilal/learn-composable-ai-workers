import type { RunResult } from "../contracts/run-result";

/**
 * A completed result is a proposal, and its numbers are checked against the
 * record and the code's own computation before anyone uses them.
 *
 * The model may write an amount; it may not decide what the record says, and it
 * may not compute the payday balance (the schema already refuses a balance it
 * says it computed itself).
 */
export type RecordFacts = {
	/** The amount the record holds, per invoice id. */
	amounts: Record<string, string>;
	/** The payday balance, computed by code from the record. */
	paydayBalance: (optionId: string) => string;
};

export function agreesWithRecord(
	result: RunResult,
	record: RecordFacts,
): { ok: boolean; problems: string[] } {
	if (result.status !== "completed") return { ok: true, problems: [] };
	const problems: string[] = [];
	for (const option of result.options) {
		const recorded = record.amounts[option.invoiceId];
		if (recorded !== undefined && recorded !== option.amount) {
			problems.push(`${option.id}: the amount ${option.amount} is not the record's ${recorded}`);
		}
		const computed = record.paydayBalance(option.id);
		if (option.balanceOnPayday.value !== computed) {
			problems.push(`${option.id}: the payday balance ${option.balanceOnPayday.value} is not the code's ${computed}`);
		}
	}
	return { ok: problems.length === 0, problems };
}
