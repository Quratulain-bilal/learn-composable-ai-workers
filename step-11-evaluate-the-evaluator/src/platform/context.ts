/**
 * Context planner: what one assignment loads, within a token budget.
 * Instructions always come first and are never dropped; the case comes
 * before memory. Everything is tied to the assignment's one correlation ID.
 */

export interface ContextSource {
  id: string;
  kind: "instructions" | "case" | "memory";
  text: string;
}

export interface PlannedContext {
  correlationId: string;
  sources: ContextSource[];
  dropped: string[];
  usedTokens: number;
  budgetTokens: number;
}

/** Rough, cheap estimate (about four characters per token). */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

const PRIORITY: Record<ContextSource["kind"], number> = {
  instructions: 0,
  case: 1,
  memory: 2,
};

export function planContext(
  assignment: { correlationId: string },
  sources: ContextSource[],
  budgetTokens: number,
): PlannedContext {
  const ordered = [...sources].sort((a, b) => PRIORITY[a.kind] - PRIORITY[b.kind]);
  const chosen: ContextSource[] = [];
  const dropped: string[] = [];
  let usedTokens = 0;

  for (const source of ordered) {
    const cost = estimateTokens(source.text);
    if (usedTokens + cost <= budgetTokens) {
      chosen.push(source);
      usedTokens += cost;
    } else {
      dropped.push(source.id);
    }
  }

  // Instructions are not optional: if they alone do not fit, refuse.
  if (sources.some((s) => s.kind === "instructions") && !chosen.some((s) => s.kind === "instructions")) {
    throw new Error("instructions do not fit the token budget");
  }

  return {
    correlationId: assignment.correlationId,
    sources: chosen,
    dropped,
    usedTokens,
    budgetTokens,
  };
}
