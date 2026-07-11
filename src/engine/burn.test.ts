import { describe, expect, it } from 'vitest';
import { Recipe } from './model';
import { cookSuccess, DEFAULT_BURN_AT_ONE } from './burn';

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

describe('cookSuccess', () => {
  it('is 1 for recipes without burn info', () => {
    expect(cookSuccess(recipe(), { cookingLevel: 1, gauntlets: false })).toBe(1);
  });

  it('is 1 at and above the stop-burn level', () => {
    const r = recipe({ stop: 74 });
    expect(cookSuccess(r, { cookingLevel: 74, gauntlets: false })).toBe(1);
    expect(cookSuccess(r, { cookingLevel: 99, gauntlets: false })).toBe(1);
  });

  it('is 1 - atOne at level 1', () => {
    const r = recipe({ stop: 74, atOne: 0.5 });
    expect(cookSuccess(r, { cookingLevel: 1, gauntlets: false })).toBeCloseTo(0.5, 10);
    expect(cookSuccess(recipe({ stop: 74 }), { cookingLevel: 1, gauntlets: false }))
      .toBeCloseTo(1 - DEFAULT_BURN_AT_ONE, 10);
  });

  it('interpolates linearly between level 1 and the stop level', () => {
    const r = recipe({ stop: 81, atOne: 0.4 }); // stop - 1 = 80
    // halfway (level 41): burn = 0.4 * 40/80 = 0.2
    expect(cookSuccess(r, { cookingLevel: 41, gauntlets: false })).toBeCloseTo(0.8, 10);
  });

  it('uses the gauntlets stop level when gauntlets are on', () => {
    const r = recipe({ stop: 74, stopGauntlets: 64 });
    expect(cookSuccess(r, { cookingLevel: 64, gauntlets: true })).toBe(1);
    expect(cookSuccess(r, { cookingLevel: 64, gauntlets: false })).toBeLessThan(1);
    // gauntlets with no stopGauntlets fall back to stop
    const noEffect = recipe({ stop: 74 });
    expect(cookSuccess(noEffect, { cookingLevel: 64, gauntlets: true }))
      .toBe(cookSuccess(noEffect, { cookingLevel: 64, gauntlets: false }));
  });

  it('clamps the level up to the recipe requirement', () => {
    const r = recipe({ stop: 74 }, 40);
    expect(cookSuccess(r, { cookingLevel: 1, gauntlets: false }))
      .toBe(cookSuccess(r, { cookingLevel: 40, gauntlets: false }));
  });

  it('still burns at 99 when stop is 100', () => {
    const r = recipe({ stop: 100, atOne: 0.6 });
    const s = cookSuccess(r, { cookingLevel: 99, gauntlets: false });
    expect(s).toBeLessThan(1);
    expect(s).toBeCloseTo(1 - 0.6 / 99, 10);
  });
});
