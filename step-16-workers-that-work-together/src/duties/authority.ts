import { compareDates, parseCivilDate } from "../money/date.ts";
import type { DutyRecord, QuietHours } from "./types.ts";

/**
 * The authority diff is computed by code, field by field. The model may parse
 * an instruction into a structured change, but it never labels that change as
 * tightening; the comparators below do (design call, NOTES.md).
 */

export type Tightness = "same" | "tighter" | "looser" | "mixed";

export interface AuthorityDiff {
  readonly field: string;
  readonly before: string;
  readonly after: string;
  readonly verdict: Tightness;
}

function invert(verdict: Tightness): Tightness {
  if (verdict === "tighter") return "looser";
  if (verdict === "looser") return "tighter";
  return verdict;
}

function setVerdict(before: readonly string[], after: readonly string[]): Tightness {
  const oldSet = new Set(before);
  const newSet = new Set(after);
  const added = [...newSet].some((item) => !oldSet.has(item));
  const removed = [...oldSet].some((item) => !newSet.has(item));
  if (!added && !removed) return "same";
  if (!removed) return "tighter";
  if (!added) return "looser";
  return "mixed";
}

function capVerdict(before: number | undefined, after: number | undefined): Tightness {
  if (before === after) return "same";
  if (before === undefined) return "tighter";
  if (after === undefined) return "looser";
  return after <= before ? "tighter" : "looser";
}

function lowerIsTighter(before: number, after: number): Tightness {
  return after === before ? "same" : after < before ? "tighter" : "looser";
}

function minutesOf(hhmm: string): number {
  const [hour, minute] = hhmm.split(":").map(Number);
  return (hour ?? 0) * 60 + (minute ?? 0);
}

function quietSet(hours: QuietHours): Set<number> {
  const start = minutesOf(hours.start);
  const end = minutesOf(hours.end);
  const set = new Set<number>();
  if (start === end) {
    for (let minute = 0; minute < 1440; minute++) set.add(minute);
    return set;
  }
  let minute = start;
  for (let guard = 0; guard < 1441; guard++) {
    set.add(minute);
    if (minute === end) break;
    minute = (minute + 1) % 1440;
  }
  return set;
}

function quietVerdict(before: QuietHours, after: QuietHours): Tightness {
  const oldSet = quietSet(before);
  const newSet = quietSet(after);
  const added = [...newSet].some((minute) => !oldSet.has(minute));
  const removed = [...oldSet].some((minute) => !newSet.has(minute));
  if (!added && !removed) return "same";
  if (!removed) return "tighter";
  if (!added) return "looser";
  return "mixed";
}

function deadlineVerdict(before: string | undefined, after: string | undefined): Tightness {
  if (before === after) return "same";
  if (before === undefined) return "tighter";
  if (after === undefined) return "looser";
  const order = compareDates(parseCivilDate(before), parseCivilDate(after));
  return order === 0 ? "same" : order > 0 ? "tighter" : "looser";
}

function scheduleVerdict(before: readonly string[], after: readonly string[]): Tightness {
  const verdict = setVerdict(before, after);
  if (verdict !== "mixed") return verdict;
  const firstOld = [...before].sort()[0];
  const firstNew = [...after].sort()[0];
  if (firstNew === undefined) return "tighter";
  if (firstOld === undefined) return "looser";
  return firstNew < firstOld ? "tighter" : "looser";
}

function row(field: string, before: unknown, after: unknown, verdict: Tightness): AuthorityDiff | null {
  if (verdict === "same") return null;
  return { field, before: JSON.stringify(before), after: JSON.stringify(after), verdict };
}

export function diffAuthority(before: DutyRecord, after: DutyRecord): AuthorityDiff[] {
  const rows: Array<AuthorityDiff | null> = [
    row("scope.sources", before.scope.sources, after.scope.sources, invert(setVerdict(before.scope.sources, after.scope.sources))),
    row("scope.suppliers", before.scope.suppliers, after.scope.suppliers, invert(setVerdict(before.scope.suppliers, after.scope.suppliers))),
    row("scope.actions", before.scope.actions, after.scope.actions, invert(setVerdict(before.scope.actions, after.scope.actions))),
    row("scope.maxAmountMinor", before.scope.maxAmountMinor, after.scope.maxAmountMinor, capVerdict(before.scope.maxAmountMinor, after.scope.maxAmountMinor)),
    row("schedule", before.schedule, after.schedule, scheduleVerdict(before.schedule, after.schedule)),
    row("events", before.events, after.events, invert(setVerdict(before.events, after.events))),
    row("deadline", before.deadline, after.deadline, deadlineVerdict(before.deadline, after.deadline)),
    row("envelope.approvals", before.envelope.approvals, after.envelope.approvals, setVerdict(before.envelope.approvals, after.envelope.approvals)),
    row("envelope.autoApproveBelowMinor", before.envelope.autoApproveBelowMinor, after.envelope.autoApproveBelowMinor, lowerIsTighter(before.envelope.autoApproveBelowMinor, after.envelope.autoApproveBelowMinor)),
    row("envelope.quietHours", before.envelope.quietHours, after.envelope.quietHours, quietVerdict(before.envelope.quietHours, after.envelope.quietHours)),
    row("envelope.stopConditions", before.envelope.stopConditions, after.envelope.stopConditions, setVerdict(before.envelope.stopConditions, after.envelope.stopConditions)),
    row("envelope.targetLevel", before.envelope.targetLevel, after.envelope.targetLevel, lowerIsTighter(before.envelope.targetLevel, after.envelope.targetLevel)),
  ];
  return rows.filter((entry): entry is AuthorityDiff => entry !== null);
}

export function overallVerdict(diffs: readonly AuthorityDiff[]): Tightness {
  if (diffs.some((diff) => diff.verdict === "mixed")) return "mixed";
  const looser = diffs.some((diff) => diff.verdict === "looser");
  const tighter = diffs.some((diff) => diff.verdict === "tighter");
  if (looser && tighter) return "mixed";
  if (looser) return "looser";
  if (tighter) return "tighter";
  return "same";
}

export function looseningFields(diffs: readonly AuthorityDiff[]): AuthorityDiff[] {
  return diffs.filter((diff) => diff.verdict === "looser" || diff.verdict === "mixed");
}
