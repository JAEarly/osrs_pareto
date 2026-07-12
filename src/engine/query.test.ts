import { describe, expect, it } from 'vitest';
import { ALL_RECIPES } from '../data';
import { ALL_ROUTES, ALL_SKILLS, Skill } from './model';
import { enumerateAllStrategies } from './enumerate';
import { evaluateStrategies } from './evaluate';
import { queryStrategies } from './query';
import { PriceInfo } from '../lib/prices';
import { ALL_QUESTS } from '../data';

// Synthetic prices covering every item in the data set.
const nameToId = new Map<string, number>();
const latest = new Map<number, PriceInfo>();
{
  const names = new Set<string>();
  for (const r of ALL_RECIPES) for (const s of [...r.inputs, ...r.outputs]) names.add(s.item);
  let id = 1;
  for (const name of [...names].sort()) {
    nameToId.set(name, id);
    latest.set(id, { high: 100, low: 90, lowVolume: 50, highVolume: 50 });
    id++;
  }
}

const evaluated = evaluateStrategies(enumerateAllStrategies(ALL_RECIPES), nameToId, latest, {
  cookingLevel: 99,
  craftingLevel: 99,
  gauntlets: false,
});
const maxLevels = Object.fromEntries(ALL_SKILLS.map(s => [s, 99])) as Record<Skill, number>;

function query(skills: Skill[]) {
  return queryStrategies(evaluated, {
    userLevels: maxLevels,
    selectedSkills: new Set(skills),
    enabledRoutes: new Set(ALL_ROUTES),
    includeLowVolume: true,
    completedQuests: new Set(ALL_QUESTS),
  });
}

describe('queryStrategies multi-skill match', () => {
  it('requires xp in every selected skill', () => {
    const { rows } = query(['mining', 'smithing', 'fletching']);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.xpPerHour.mining ?? 0).toBeGreaterThan(0);
      expect(row.xpPerHour.smithing ?? 0).toBeGreaterThan(0);
      expect(row.xpPerHour.fletching ?? 0).toBeGreaterThan(0);
    }
    // Arrows from mined ore qualify; arrows from bought bars must not.
    const keys = rows.map(r => r.key);
    expect(keys.some(k => k.startsWith('fletch:Bronze arrow') && k.includes('mine:'))).toBe(true);
    expect(keys.some(k => k.startsWith('fletch:') && k.includes('(buy:Bronze bar)'))).toBe(false);
  });

  it('single skill behaves as before (any strategy with that xp)', () => {
    const { rows } = query(['smithing']);
    expect(rows.some(r => r.key === 'smith:Bronze dagger(buy:Bronze bar)')).toBe(true);
  });

  it('impossible combinations return no rows', () => {
    const { rows } = query(['cooking', 'smithing']);
    expect(rows).toHaveLength(0);
  });
});
