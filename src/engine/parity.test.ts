// Parity: the generic engine must reproduce the legacy smithing-only
// economics for the buy / smelt / mine bar sources.
// Legacy lib/{recipes,economics}.ts are kept as fixtures until phase 2.

import { describe, expect, it } from 'vitest';
import { RECIPES, recipeXp } from './legacy/recipes';
import { evaluate } from './legacy/economics';
import {
  BarSource,
  MINE_TICKS_PER_ORE,
  ORE_REQUIREMENTS,
  SMELT_TICKS_PER_BAR,
  SMITH_TICKS_PER_ITEM,
} from './legacy/constants';
import { PriceInfo } from '../lib/prices';
import { RECIPES_BY_OUTPUT } from '../data';
import { enumerateStrategiesForItem } from './enumerate';
import { evaluateStrategies, saleTaxPerItem, TICKS_PER_HOUR } from './evaluate';

// Deterministic synthetic prices: every referenced item gets an id and a price.
const names = new Set<string>();
for (const r of RECIPES) {
  names.add(r.name);
  names.add(r.barName);
  for (const [ore] of ORE_REQUIREMENTS[r.barName] ?? []) names.add(ore);
}
const nameToId = new Map<string, number>();
const latest = new Map<number, PriceInfo>();
let id = 1;
for (const name of [...names].sort()) {
  nameToId.set(name, id);
  latest.set(id, { high: id * 31 + 7, low: id * 29 + 3, lowVolume: 50, highVolume: 50 });
  id++;
}

function newStrategyKey(itemName: string, barName: string, source: BarSource): string {
  const ores = (ORE_REQUIREMENTS[barName] ?? [])
    .map(([ore]) => `${source === 'smelt' ? 'buy' : 'mine'}:${ore}`)
    .join('+');
  if (source === 'buy') return `smith:${itemName}(buy:${barName})`;
  return `smith:${itemName}(smelt:${barName}(${ores}))`;
}

const SAMPLE_ITEMS = [
  'Bronze dagger',        // simplest case
  'Bronze bolts (unf)',   // x10 output
  'Steel cannonball',     // xp override, x4 output
  'Rune platebody',       // 5 bars, deep chain
  'Adamant platelegs',    // 3 bars, 6 coal per bar
];

describe.each(['buy', 'smelt', 'mine'] as BarSource[])('source=%s', source => {
  const oldRecipes = RECIPES.filter(r => SAMPLE_ITEMS.includes(r.name));
  const oldResults = evaluate(oldRecipes, source, nameToId, latest);

  it.each(SAMPLE_ITEMS)('%s matches legacy profit and smithing xp', itemName => {
    const oldResult = oldResults.find(r => r.name === itemName)!;
    const recipe = RECIPES.find(r => r.name === itemName)!;
    const key = newStrategyKey(itemName, recipe.barName, source);

    const strategies = enumerateStrategiesForItem(itemName, RECIPES_BY_OUTPUT);
    const strategy = strategies.find(s => s.key === key);
    expect(strategy, `strategy ${key} should exist`).toBeDefined();

    const [evaluated] = evaluateStrategies([strategy!], nameToId, latest, { cookingLevel: 99, gauntlets: false });
    expect(evaluated).toBeDefined();

    // The new engine applies the 2% GE sale tax, which the legacy code did
    // not — subtract the tax from the legacy profit before comparing.
    let cycleTicks = SMITH_TICKS_PER_ITEM;
    if (source !== 'buy') cycleTicks += recipe.barCount * SMELT_TICKS_PER_BAR;
    if (source === 'mine') {
      for (const [ore, qty] of ORE_REQUIREMENTS[recipe.barName] ?? []) {
        cycleTicks += (MINE_TICKS_PER_ORE[ore] ?? 0) * qty * recipe.barCount;
      }
    }
    const cyclesPerHour = TICKS_PER_HOUR / cycleTicks;
    const taxPerHour = saleTaxPerItem(oldResult.sellPrice) * recipe.outputQty * cyclesPerHour;

    expect(evaluated.profitPerHour).toBeCloseTo(oldResult.profit - taxPerHour, 6);
    // Legacy xp was all smithing xp (smelt xp included for smelt/mine);
    // mining xp is additive-new and lives under its own skill.
    expect(evaluated.xpPerHour.smithing).toBeCloseTo(oldResult.xp, 6);
    if (source === 'mine') {
      expect(evaluated.xpPerHour.mining ?? 0).toBeGreaterThan(0);
    }
    // Legacy sanity: per-action smithing xp
    expect(recipeXp(recipe)).toBeGreaterThan(0);
  });
});
