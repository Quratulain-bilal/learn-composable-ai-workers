import type { Measure, ModelRecord, ProductRunRecord } from "../src/contracts/benchmarks";
// Computes every measure from the records, never from what a model or a person
// says about them. A zero denominator is undefined, never 0 or 100 percent.

/** numerator / denominator, or undefined when the denominator is zero. */
export function ratio(numerator: number, denominator: number): number | undefined {
	return denominator === 0 ? undefined : numerator / denominator;
}

/** The value of one measure: recomputed from its counts when it has them. */
export function measureValue(measure: Measure): number | undefined {
	if (measure.counts) return ratio(measure.counts.numerator, measure.counts.denominator);
	return measure.value;
}

/** Alert precision and recall, each possibly undefined, from the record. */
export function interruptionScores(record: ProductRunRecord): {
	precision: number | undefined;
	recall: number | undefined;
} {
	return {
		precision: measureValue(record.measures.alertPrecision),
		recall: measureValue(record.measures.alertRecall),
	};
}

/** pass^k: the share of cases that were right in every one of k runs. */
export function passK(caseResults: boolean[][]): number | undefined {
	if (caseResults.length === 0) return undefined;
	const allRight = caseResults.filter((runs) => runs.length > 0 && runs.every(Boolean));
	return allRight.length / caseResults.length;
}

/** Cost per accepted task: every attempt's cost over accepted tasks; undefined if none. */
export function costPerAcceptedTask(record: ModelRecord): number | undefined {
	if (record.accepted === 0) return undefined;
	return record.variable_cost_usd / record.accepted;
}

/** One product table row, as the scorer writes it. */
export function productRow(record: ProductRunRecord): string {
	const show = (measure: Measure) => {
		const value = measureValue(measure);
		if (value !== undefined) return value.toFixed(2);
		return measure.label === "unavailable" ? "unavailable" : "undefined";
	};
	const { precision, recall } = interruptionScores(record);
	const m = record.measures;
	return [
		record.system,
		show(m.acceptance),
		show(m.accuracy),
		precision === undefined ? show(m.alertPrecision) : precision.toFixed(2),
		recall === undefined ? show(m.alertRecall) : recall.toFixed(2),
		show(m.quietDayInterruptions),
		show(m.reviewMinutes),
		show(m.costPerAcceptedTask),
	].join(" | ");
}

/** One model table row, as the scorer writes it. */
export function modelRow(record: ModelRecord): string {
	const cost = costPerAcceptedTask(record);
	return [
		record.duty,
		record.provider,
		record.model_id,
		String(record.runs),
		String(record.accepted),
		String(record.critical_defects),
		cost === undefined ? "undefined" : `$${cost.toFixed(4)}`,
	].join(" | ");
}
