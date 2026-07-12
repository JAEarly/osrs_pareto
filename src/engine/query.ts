// Query layer — filter evaluated strategies by user levels/routes/volume,
// attach the selected-skill xp sum, and compute the global Pareto front.

import { ALL_SKILLS, EvaluatedStrategy, RouteLabel, Skill, selectedXp } from './model';
import { LOW_VOLUME_THRESHOLD, meetsLevels, meetsQuests } from './evaluate';
import { paretoFront } from './pareto';

export interface StrategyRow extends EvaluatedStrategy {
  /** xp/hr summed over the user's selected skills. */
  xpSel: number;
}

export interface QueryOptions {
  userLevels: Record<Skill, number>;
  selectedSkills: ReadonlySet<Skill>;
  enabledRoutes: ReadonlySet<RouteLabel>;
  includeLowVolume: boolean;
  completedQuests: ReadonlySet<string>;
}

export interface QueryResult {
  rows: StrategyRow[];
  front: Set<string>; // strategy keys on the Pareto front
}

export function queryStrategies(
  evaluated: EvaluatedStrategy[],
  opts: QueryOptions,
): QueryResult {
  // A strategy qualifies only if it trains *every* selected skill — picking
  // mining + smithing + fletching means "level these together", so a chain
  // that buys bars (no mining xp) doesn't count.
  const trainsAllSelected = (s: EvaluatedStrategy) =>
    [...opts.selectedSkills].every(skill => (s.xpPerHour[skill] ?? 0) > 0);

  // With exactly one skill selected, that skill must be the *final* step
  // (the root action) — otherwise it's an upstream gather feeding a craft
  // in a different skill (e.g. chopping logs to fletch headless arrows
  // isn't really "woodcutting"), which misrepresents the single skill.
  const finalStepMatchesSingleSelection = (s: EvaluatedStrategy) => {
    if (opts.selectedSkills.size !== 1) return true;
    const [only] = opts.selectedSkills;
    return s.root.recipe.skill === only;
  };

  // Nothing selected → don't gate on a skill at all; show every item's total
  // xp/hr (across whatever skills it trains) vs. gp/hr.
  const xpSkills = opts.selectedSkills.size === 0 ? new Set(ALL_SKILLS) : opts.selectedSkills;

  const rows = evaluated
    .filter(s => meetsLevels(s.levelReqs, opts.userLevels))
    .filter(s => meetsQuests(s.questReqs, opts.completedQuests))
    .filter(s => opts.enabledRoutes.has(s.routeLabel))
    .filter(s => opts.includeLowVolume || s.volume >= LOW_VOLUME_THRESHOLD)
    .filter(trainsAllSelected)
    .filter(finalStepMatchesSingleSelection)
    .map(s => ({ ...s, xpSel: selectedXp(s, xpSkills) }))
    .filter(s => s.xpSel > 0);

  const front = new Set(
    paretoFront(rows, r => r.profitPerHour, r => r.xpSel).map(r => r.key),
  );
  return { rows, front };
}

/** Best XP / Balanced / Best GP picks from the front. Balanced = highest-xp front row still turning a profit. */
export function bestPicks(result: QueryResult): { label: string; row: StrategyRow }[] {
  const front = result.rows.filter(r => result.front.has(r.key));
  if (front.length === 0) return [];

  const bestXp = front.reduce((a, b) =>
    b.xpSel !== a.xpSel ? (b.xpSel > a.xpSel ? b : a) : b.profitPerHour > a.profitPerHour ? b : a,
  );
  const bestGp = front.reduce((a, b) =>
    b.profitPerHour !== a.profitPerHour
      ? (b.profitPerHour > a.profitPerHour ? b : a)
      : b.xpSel > a.xpSel ? b : a,
  );
  const balanced =
    [...front].sort((a, b) => b.xpSel - a.xpSel).find(r => r.profitPerHour > 0) ?? bestGp;

  return [
    { label: 'Best XP', row: bestXp },
    { label: 'Balanced', row: balanced },
    { label: 'Best GP', row: bestGp },
  ];
}
