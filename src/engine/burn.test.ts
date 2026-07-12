import { describe, expect, it } from 'vitest';
import { Recipe } from './model';
import { actionSuccess, DEFAULT_BURN_AT_ONE } from './burn';

function recipe(burn?: Recipe['burn'], level = 1): Recipe {
  return {
    id: 'cook:Test',
    name: 'Cook test',
    skill: 'cooking',
    inputs: [{ item: 'Raw test', qty: 1 }],
    outputs: [{ item: 'Test', qty: 1 }],
    xp: { cooking: 100 },
    levels: { cooking: level },
    ticks: 4,
    burn,
  };
}

function gemRecipe(crush?: Recipe['crush'], level = 1): Recipe {
  return {
    id: 'craft:Test gem',
    name: 'Cut test gem',
    skill: 'crafting',
    inputs: [{ item: 'Uncut test gem', qty: 1 }],
    outputs: [{ item: 'Test gem', qty: 1 }],
    xp: { crafting: 50 },
    levels: { crafting: level },
    ticks: 2,
    crush,
  };
}

describe('actionSuccess', () => {
  it('is 1 for recipes without burn info', () => {
    expect(actionSuccess(recipe(), { cookingLevel: 1, craftingLevel: 1, gauntlets: false })).toBe(1);
  });

  it('is 1 at and above the stop-burn level', () => {
    const r = recipe({ stop: 74 });
    expect(actionSuccess(r, { cookingLevel: 74, craftingLevel: 1, gauntlets: false })).toBe(1);
    expect(actionSuccess(r, { cookingLevel: 99, craftingLevel: 1, gauntlets: false })).toBe(1);
  });

  it('is 1 - atOne at level 1', () => {
    const r = recipe({ stop: 74, atOne: 0.5 });
    expect(actionSuccess(r, { cookingLevel: 1, craftingLevel: 1, gauntlets: false })).toBeCloseTo(0.5, 10);
    expect(actionSuccess(recipe({ stop: 74 }), { cookingLevel: 1, craftingLevel: 1, gauntlets: false }))
      .toBeCloseTo(1 - DEFAULT_BURN_AT_ONE, 10);
  });

  it('interpolates linearly between level 1 and the stop level', () => {
    const r = recipe({ stop: 81, atOne: 0.4 }); // stop - 1 = 80
    // halfway (level 41): burn = 0.4 * 40/80 = 0.2
    expect(actionSuccess(r, { cookingLevel: 41, craftingLevel: 1, gauntlets: false })).toBeCloseTo(0.8, 10);
  });

  it('uses the gauntlets stop level when gauntlets are on', () => {
    const r = recipe({ stop: 74, stopGauntlets: 64 });
    expect(actionSuccess(r, { cookingLevel: 64, craftingLevel: 1, gauntlets: true })).toBe(1);
    expect(actionSuccess(r, { cookingLevel: 64, craftingLevel: 1, gauntlets: false })).toBeLessThan(1);
    // gauntlets with no stopGauntlets fall back to stop
    const noEffect = recipe({ stop: 74 });
    expect(actionSuccess(noEffect, { cookingLevel: 64, craftingLevel: 1, gauntlets: true }))
      .toBe(actionSuccess(noEffect, { cookingLevel: 64, craftingLevel: 1, gauntlets: false }));
  });

  it('clamps the level up to the recipe requirement', () => {
    const r = recipe({ stop: 74 }, 40);
    expect(actionSuccess(r, { cookingLevel: 1, craftingLevel: 1, gauntlets: false }))
      .toBe(actionSuccess(r, { cookingLevel: 40, craftingLevel: 1, gauntlets: false }));
  });

  it('still burns at 99 when stop is 100', () => {
    const r = recipe({ stop: 100, atOne: 0.6 });
    const s = actionSuccess(r, { cookingLevel: 99, craftingLevel: 1, gauntlets: false });
    expect(s).toBeLessThan(1);
    expect(s).toBeCloseTo(1 - 0.6 / 99, 10);
  });

  it('is 1 for recipes without crush info', () => {
    expect(actionSuccess(gemRecipe(), { cookingLevel: 1, craftingLevel: 1, gauntlets: false })).toBe(1);
  });

  it('is successAtMin at the recipe level requirement', () => {
    const r = gemRecipe({ successAtMin: 0.5, successAtNinetyNine: 0.9, xp: 3, output: { item: 'Crushed gem', qty: 1 } }, 13);
    expect(actionSuccess(r, { cookingLevel: 1, craftingLevel: 13, gauntlets: false })).toBeCloseTo(0.5, 10);
  });

  it('is successAtNinetyNine at level 99', () => {
    const r = gemRecipe({ successAtMin: 0.5, successAtNinetyNine: 0.9, xp: 3, output: { item: 'Crushed gem', qty: 1 } }, 13);
    expect(actionSuccess(r, { cookingLevel: 1, craftingLevel: 99, gauntlets: false })).toBeCloseTo(0.9, 10);
  });

  it('interpolates linearly between the level requirement and 99', () => {
    // min level 1, so level 50 is halfway to 99
    const r = gemRecipe({ successAtMin: 0.5, successAtNinetyNine: 0.98, xp: 3, output: { item: 'Crushed gem', qty: 1 } }, 1);
    expect(actionSuccess(r, { cookingLevel: 1, craftingLevel: 50, gauntlets: false })).toBeCloseTo(0.74, 10);
  });

  it('clamps the crafting level up to the recipe requirement', () => {
    const r = gemRecipe({ successAtMin: 0.5, successAtNinetyNine: 0.9, xp: 3, output: { item: 'Crushed gem', qty: 1 } }, 13);
    expect(actionSuccess(r, { cookingLevel: 1, craftingLevel: 1, gauntlets: false }))
      .toBe(actionSuccess(r, { cookingLevel: 1, craftingLevel: 13, gauntlets: false }));
  });
});
