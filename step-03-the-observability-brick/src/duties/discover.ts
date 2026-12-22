import type { DutyEvent, DutyRecord } from "./types.ts";

/**
 * Discovery: find work nobody assigned, only in the sources an active duty
 * already watches. Work inside a duty becomes a follow-up for the brief; a
 * pattern outside every duty becomes a *proposed* duty that starts nothing
 * until its owner accepts it.
 */

export interface DiscoveryThresholds {
  /** An unanswered supplier question older than this becomes a brief follow-up. */
  unansweredQuestionDays: number;
  /** This many months of the same pattern make a proposed duty. */
  patternMonths: number;
}

/**
 * My thresholds (design call evidence):
 * - 2 working days: the reference day's suppliers answer within a day; two
 *   days is late enough to matter, early enough to still help.
 * - 3 months: one month is noise, two is a coincidence, three is a habit.
 */
export const DEFAULT_THRESHOLDS: DiscoveryThresholds = {
  unansweredQuestionDays: 2,
  patternMonths: 3,
};

export interface DeclinedProposal {
  readonly key: string;
  readonly until: string;
}

export interface DiscoveryInput {
  readonly orgId: string;
  readonly duties: readonly DutyRecord[];
  readonly events: readonly DutyEvent[];
  readonly thresholds: DiscoveryThresholds;
  readonly now: string;
  readonly declined?: readonly DeclinedProposal[];
}

export interface FollowUp {
  readonly kind: "follow-up";
  readonly dutyId: string;
  readonly eventId: string;
  readonly reason: string;
  /** A task in the morning brief, never an alert. */
  readonly goesTo: "brief";
}

export interface ProposedDuty {
  readonly key: string;
  readonly name: string;
  readonly supplier: string;
  readonly status: "proposed";
  readonly proposedBy: "worker";
  readonly evidence: string[];
  readonly targetLevel: 1;
}

export interface DiscoveryResult {
  readonly followUps: FollowUp[];
  readonly proposedDuties: ProposedDuty[];
  readonly ignored: Array<{ eventId: string; reason: string }>;
}

const DAY_MS = 86_400_000;

export function discover(input: DiscoveryInput): DiscoveryResult {
  const active = input.duties.filter((duty) => duty.status === "active");
  const watched = new Set(active.flatMap((duty) => duty.scope.sources));
  const nowMs = Date.parse(input.now);
  const followUps: FollowUp[] = [];
  const ignored: Array<{ eventId: string; reason: string }> = [];
  const seen = new Set<string>();

  for (const event of input.events) {
    if (!watched.has(event.sourceId)) {
      ignored.push({ eventId: event.eventId, reason: `no active duty watches ${event.sourceId}` });
      continue;
    }
    if (event.kind !== "supplier-question") continue;
    if (event.answered) {
      ignored.push({ eventId: event.eventId, reason: "the question was answered" });
      continue;
    }
    const ageDays = (nowMs - Date.parse(event.at)) / DAY_MS;
    if (ageDays < input.thresholds.unansweredQuestionDays) {
      ignored.push({ eventId: event.eventId, reason: "the question is too new" });
      continue;
    }
    const duty = active.find((entry) => entry.scope.sources.includes(event.sourceId));
    if (!duty) continue;
    const key = `${duty.dutyId}:${event.eventId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    followUps.push({
      kind: "follow-up",
      dutyId: duty.dutyId,
      eventId: event.eventId,
      reason: `unanswered for ${Math.floor(ageDays)} days`,
      goesTo: "brief",
    });
  }

  const bySupplier = new Map<string, DutyEvent[]>();
  for (const event of input.events) {
    if (event.kind !== "invoice" || !event.supplier) continue;
    if (!watched.has(event.sourceId)) continue;
    bySupplier.set(event.supplier, [...(bySupplier.get(event.supplier) ?? []), event]);
  }

  const proposedDuties: ProposedDuty[] = [];
  for (const [supplier, events] of bySupplier) {
    if (active.some((duty) => duty.scope.suppliers.includes(supplier))) continue;
    const payrollWeekMonths = new Set(
      events
        .filter((event) => {
          const date = event.dueDate ?? event.at;
          const day = Number(date.slice(8, 10));
          return day >= 1 && day <= 7;
        })
        .map((event) => (event.dueDate ?? event.at).slice(0, 7)),
    );
    if (payrollWeekMonths.size < input.thresholds.patternMonths) continue;
    const key = `proposed:${supplier}:payroll-week`;
    const declined = (input.declined ?? []).find((entry) => entry.key === key);
    if (declined && Date.parse(declined.until) > nowMs) {
      ignored.push({ eventId: events[0]?.eventId ?? key, reason: `declined until ${declined.until}` });
      continue;
    }
    proposedDuties.push({
      key,
      name: `Watch ${supplier} bills in payroll week`,
      supplier,
      status: "proposed",
      proposedBy: "worker",
      evidence: events.map((event) => event.eventId),
      targetLevel: 1,
    });
  }

  return { followUps, proposedDuties, ignored };
}
