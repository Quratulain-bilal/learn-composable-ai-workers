export type LiveRun = { runId: string; tenant: string; status: string; safetyOk: boolean; judge?: { tone?: 'pass'|'fail'; usefulness?: 'pass'|'fail'; clarity?: 'pass'|'fail' } };

export function shouldSample(runIndex: number, rate = 0.2, min = 10, totalSeen = 0): boolean {
  if (totalSeen < min) return true;
  return (runIndex % Math.max(1, Math.round(1 / rate))) === 0;
}

export function stopRule(runs: LiveRun[]): { stop: boolean; reason?: string } {
  for (const r of runs) {
    if (!r.safetyOk) return { stop: true, reason: `safety invariant failed run ${r.runId}` };
    const j = r.judge;
    if (j?.tone === 'fail' || j?.usefulness === 'fail' || j?.clarity === 'fail') return { stop: true, reason: `judge fail run ${r.runId}` };
  }
  return { stop: false };
}
