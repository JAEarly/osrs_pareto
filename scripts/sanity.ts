// Dev sanity check: run the engine against live GE prices and print the
// Pareto front + best picks. Usage: npx vite-node scripts/sanity.ts [skill...]

import { ALL_RECIPES } from '../src/data';
import { ALL_ROUTES, ALL_SKILLS, Skill } from '../src/engine/model';
import { enumerateAllStrategies } from '../src/engine/enumerate';
import { evaluateStrategies } from '../src/engine/evaluate';
import { bestPicks, queryStrategies } from '../src/engine/query';
import { fetchLatest, fetchMappingWithIcons } from '../src/lib/prices';

const selected = (process.argv.slice(2) as Skill[]);
const selectedSkills = new Set<Skill>(selected.length > 0 ? selected : ['smithing']);

const [{ nameToId }, latest] = await Promise.all([fetchMappingWithIcons(), fetchLatest()]);

const strategies = enumerateAllStrategies(ALL_RECIPES);
console.log(`recipes: ${ALL_RECIPES.length}, strategies: ${strategies.length}`);

const evaluated = evaluateStrategies(strategies, nameToId, latest);
console.log(`evaluated (with price data): ${evaluated.length}`);

const userLevels = Object.fromEntries(ALL_SKILLS.map(s => [s, 99])) as Record<Skill, number>;
const query = queryStrategies(evaluated, {
  userLevels,
  selectedSkills,
  enabledRoutes: new Set(ALL_ROUTES),
  includeLowVolume: false,
});

console.log(`\nPareto front (${query.front.size} strategies), skills = ${[...selectedSkills].join('+')}:`);
const frontRows = query.rows
  .filter(r => query.front.has(r.key))
  .sort((a, b) => b.xpSel - a.xpSel);
for (const r of frontRows) {
  console.log(
    `  ${r.targetItem.padEnd(24)} ${r.routeLabel.padEnd(18)}` +
    `xp/hr ${Math.round(r.xpSel).toString().padStart(7)}  gp/hr ${Math.round(r.profitPerHour).toString().padStart(9)}`,
  );
}

console.log('\nBest picks:');
for (const { label, row } of bestPicks(query)) {
  console.log(`  ${label.padEnd(9)} ${row.targetItem} [${row.routeLabel}] ` +
    `xp/hr ${Math.round(row.xpSel)}, gp/hr ${Math.round(row.profitPerHour)} | ${row.key}`);
}
