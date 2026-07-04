import { describe, expect, it } from 'vitest';
import { ALL_RECIPES, RECIPES_BY_OUTPUT, validateRecipes } from '../data';
import { enumerateStrategiesForItem, enumerateAllStrategies } from './enumerate';
import { Recipe } from './model';

describe('enumerateStrategiesForItem', () => {
  it('finds 5 strategies for a steel item (buy bar | smelt with 2x2 ore choices)', () => {
    const strategies = enumerateStrategiesForItem('Steel dagger', RECIPES_BY_OUTPUT);
    // buy bar + smelt bar with (buy|mine iron) x (buy|mine coal)
    expect(strategies).toHaveLength(5);
    const keys = strategies.map(s => s.key).sort();
    expect(keys).toContain('smith:Steel dagger(buy:Steel bar)');
    expect(keys).toContain(
      'smith:Steel dagger(smelt:Steel bar(mine:Iron ore+mine:Coal))',
    );
  });

  it('finds 2 strategies for a bar itself (smelt from bought or mined ore)', () => {
    const strategies = enumerateStrategiesForItem('Iron bar', RECIPES_BY_OUTPUT);
    expect(strategies.map(s => s.key).sort()).toEqual([
      'smelt:Iron bar(buy:Iron ore)',
      'smelt:Iron bar(mine:Iron ore)',
    ]);
  });

  it('scales input quantities per root action, not per output unit', () => {
    const [strategy] = enumerateStrategiesForItem('Bronze bolts (unf)', RECIPES_BY_OUTPUT)
      .filter(s => s.key === 'smith:Bronze bolts (unf)(buy:Bronze bar)');
    expect(strategy.root.kind).toBe('craft');
    if (strategy.root.kind === 'craft') {
      const [bar] = strategy.root.inputs;
      // 1 bar per action even though the action outputs 10 bolts
      expect(bar).toMatchObject({ kind: 'buy', item: 'Bronze bar', qty: 1 });
    }
  });

  it('gathering roots are strategies too (mine ore and sell)', () => {
    const strategies = enumerateStrategiesForItem('Runite ore', RECIPES_BY_OUTPUT);
    expect(strategies.map(s => s.key)).toEqual(['mine:Runite ore']);
  });

  it('enumerates every producible item without blowing up', () => {
    const all = enumerateAllStrategies(ALL_RECIPES);
    const producibleItems = new Set(all.map(s => s.targetItem));
    expect(producibleItems.size).toBe(RECIPES_BY_OUTPUT.size);
    expect(all.length).toBeLessThan(5000);
  });
});

describe('validateRecipes', () => {
  const base = {
    skill: 'smithing' as const,
    xp: { smithing: 1 },
    levels: { smithing: 1 },
    ticks: 1,
  };

  it('accepts the real data set', () => {
    expect(() => validateRecipes(ALL_RECIPES)).not.toThrow();
  });

  it('rejects duplicate ids', () => {
    const r: Recipe = { ...base, id: 'x', name: 'x', inputs: [], outputs: [{ item: 'A', qty: 1 }] };
    expect(() => validateRecipes([r, { ...r }])).toThrow(/Duplicate/);
  });

  it('rejects cycles', () => {
    const a: Recipe = {
      ...base, id: 'a', name: 'a',
      inputs: [{ item: 'B', qty: 1 }], outputs: [{ item: 'A', qty: 1 }],
    };
    const b: Recipe = {
      ...base, id: 'b', name: 'b',
      inputs: [{ item: 'A', qty: 1 }], outputs: [{ item: 'B', qty: 1 }],
    };
    expect(() => validateRecipes([a, b])).toThrow(/cycle/i);
  });
});
