// Burn expected-value propagation: a burnt attempt keeps its ticks and
// inputs but yields no xp or output; intermediates re-cook to meet demand.

import { describe, expect, it } from 'vitest';
import { Recipe } from './model';
import { buildRecipesByOutput, enumerateStrategiesForItem } from './enumerate';
import {
  evaluateStrategy,
  saleTaxPerItem,
  shoppingList,
  stepList,
  TICKS_PER_HOUR,
} from './evaluate';
import { cookSuccess } from './burn';
import { PriceInfo } from '../lib/prices';

const cookFish: Recipe = {
  id: 'cook:Fish', name: 'Cook fish', skill: 'cooking',
  inputs: [{ item: 'Raw fish', qty: 1 }], outputs: [{ item: 'Fish', qty: 1 }],
  xp: { cooking: 100 }, levels: { cooking: 40 }, ticks: 4,
  burn: { stop: 80, stopGauntlets: 60, atOne: 0.5 },
};
// The pie itself never fails, isolating the burnable intermediate.
const makePie: Recipe = {
  id: 'cook:Pie', name: 'Make pie', skill: 'cooking',
  inputs: [{ item: 'Fish', qty: 1 }, { item: 'Shell', qty: 1 }],
  outputs: [{ item: 'Pie', qty: 1 }],
  xp: { cooking: 50 }, levels: { cooking: 40 }, ticks: 4,
};

const byOutput = buildRecipesByOutput([cookFish, makePie]);
const nameToId = new Map([['Raw fish', 1], ['Fish', 2], ['Shell', 3], ['Pie', 4]]);
const latest = new Map<number, PriceInfo>([
  [1, { high: 100, low: 90, lowVolume: 50, highVolume: 50 }],
  [2, { high: 220, low: 200, lowVolume: 50, highVolume: 50 }],
  [3, { high: 50, low: 40, lowVolume: 50, highVolume: 50 }],
  [4, { high: 1100, low: 1000, lowVolume: 50, highVolume: 50 }],
]);

const ctx = { cookingLevel: 60, gauntlets: false };
const success = cookSuccess(cookFish, ctx); // 1 - 0.5 * 20/79

function strategyFor(item: string, key: string) {
  const s = enumerateStrategiesForItem(item, byOutput).find(st => st.key === key);
  expect(s, key).toBeDefined();
  return s!;
}

describe('evaluateStrategy with burn', () => {
  it('scales root output, revenue, and xp by success; ticks and cost unscaled', () => {
    const s = strategyFor('Fish', 'cook:Fish(buy:Raw fish)');
    const r = evaluateStrategy(s, nameToId, latest, ctx)!;
    expect(r.cookSuccess).toBeCloseTo(success, 10);
    expect(r.cycleTicks).toBe(4); // one attempt per cycle
    expect(r.cycleCost).toBe(100); // raw consumed either way
    expect(r.cycleRevenue).toBeCloseTo((200 - saleTaxPerItem(200)) * success, 8);
    expect(r.xpPerHour.cooking).toBeCloseTo(100 * success * (TICKS_PER_HOUR / 4), 6);
  });

  it('gauntlets push a food past its gauntlet stop level to 100%', () => {
    const s = strategyFor('Fish', 'cook:Fish(buy:Raw fish)');
    const r = evaluateStrategy(s, nameToId, latest, { cookingLevel: 60, gauntlets: true })!;
    expect(r.cookSuccess).toBe(1);
    expect(r.cycleRevenue).toBeCloseTo(200 - saleTaxPerItem(200), 8);
  });

  it('re-cooks burnable intermediates: ticks/cost scale by 1/success, xp stays flat', () => {
    const s = strategyFor('Pie', 'cook:Pie(cook:Fish(buy:Raw fish)+buy:Shell)');
    const r = evaluateStrategy(s, nameToId, latest, ctx)!;
    expect(r.cookSuccess).toBe(1); // root pie never fails
    expect(r.cycleTicks).toBeCloseTo(4 + 4 / success, 10);
    expect(r.cycleCost).toBeCloseTo(100 / success + 50, 10);
    // 1/success attempts × success xp each = 100 flat, plus the pie's 50
    const xpPerCycle = r.xpPerHour.cooking! / (TICKS_PER_HOUR / r.cycleTicks);
    expect(xpPerCycle).toBeCloseTo(150, 8);
    expect(r.cycleRevenue).toBeCloseTo(1000 - saleTaxPerItem(1000), 8);
  });

  it('step and shopping lists reflect expected attempts', () => {
    const s = strategyFor('Pie', 'cook:Pie(cook:Fish(buy:Raw fish)+buy:Shell)');
    const steps = stepList(s, ctx);
    expect(steps.map(st => st.recipe.id)).toEqual(['cook:Fish', 'cook:Pie']);
    expect(steps[0].runs).toBeCloseTo(1 / success, 10);
    expect(steps[0].success).toBeCloseTo(success, 10);
    expect(steps[1].runs).toBe(1);

    const shopping = shoppingList(s, nameToId, latest, ctx);
    const raw = shopping.find(l => l.item === 'Raw fish')!;
    expect(raw.qty).toBeCloseTo(1 / success, 10);
    expect(shopping.find(l => l.item === 'Shell')!.qty).toBe(1);
  });
});
