// Pareto front — ported from pareto.py

import { Result } from './economics';

/** Return results not dominated in (profit, xp) — maximise both. */
export function paretoFront(results: Result[]): Result[] {
  return results.filter(candidate =>
    !results.some(
      other =>
        other !== candidate &&
        other.profit >= candidate.profit &&
        other.xp >= candidate.xp &&
        (other.profit > candidate.profit || other.xp > candidate.xp),
    ),
  );
}
