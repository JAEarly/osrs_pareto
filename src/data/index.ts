// Recipe registry — merges per-skill data files, validates, and exposes the
// output index used by strategy enumeration.

import { Recipe } from './schema';
import { SMITHING_RECIPES } from './smithing';
import { GATHERING_RECIPES } from './gathering';
import { COOKING_RECIPES } from './cooking';
import { FLETCHING_RECIPES } from './fletching';
import { CRAFTING_RECIPES } from './crafting';
import { HERBLORE_RECIPES } from './herblore';
import { buildRecipesByOutput } from '../engine/enumerate';

export const ALL_RECIPES: Recipe[] = [
  ...SMITHING_RECIPES,
  ...GATHERING_RECIPES,
  ...COOKING_RECIPES,
  ...FLETCHING_RECIPES,
  ...CRAFTING_RECIPES,
  ...HERBLORE_RECIPES,
];

/**
 * Distinguishes recipes that share a display name (e.g. two ways to make
 * "Bronze arrow") by appending "(1)", "(2)", ... in encounter order.
 */
function disambiguateNames(recipes: Recipe[]): void {
  const counts = new Map<string, number>();
  for (const r of recipes) counts.set(r.name, (counts.get(r.name) ?? 0) + 1);
  const seen = new Map<string, number>();
  for (const r of recipes) {
    if ((counts.get(r.name) ?? 0) <= 1) continue;
    const n = (seen.get(r.name) ?? 0) + 1;
    seen.set(r.name, n);
    r.name = `${r.name} (${n})`;
  }
}

disambiguateNames(ALL_RECIPES);

/**
 * Throws on bad data: duplicate ids, non-positive quantities/ticks, or a
 * cycle in the item->recipe->input graph (enumeration assumes a DAG).
 */
export function validateRecipes(recipes: Recipe[]): void {
  const seen = new Set<string>();
  for (const r of recipes) {
    if (seen.has(r.id)) throw new Error(`Duplicate recipe id: ${r.id}`);
    seen.add(r.id);
    if (r.ticks <= 0) throw new Error(`${r.id}: ticks must be > 0`);
    if (r.outputs.length === 0) throw new Error(`${r.id}: no outputs`);
    for (const stack of [...r.inputs, ...r.outputs]) {
      if (stack.qty <= 0) throw new Error(`${r.id}: qty must be > 0 for ${stack.item}`);
    }
    for (const xp of Object.values(r.xp)) {
      if (xp < 0) throw new Error(`${r.id}: negative xp`);
    }
  }

  // DAG check: item depends on the inputs of every recipe that outputs it.
  const byOutput = buildRecipesByOutput(recipes);
  const WHITE = 0, GRAY = 1, BLACK = 2;
  const color = new Map<string, number>();
  const stack: string[] = [];

  function visit(item: string): void {
    const c = color.get(item) ?? WHITE;
    if (c === BLACK) return;
    if (c === GRAY) {
      const start = stack.indexOf(item);
      throw new Error(`Recipe cycle: ${[...stack.slice(start), item].join(' -> ')}`);
    }
    color.set(item, GRAY);
    stack.push(item);
    for (const recipe of byOutput.get(item) ?? []) {
      for (const input of recipe.inputs) visit(input.item);
    }
    stack.pop();
    color.set(item, BLACK);
  }

  for (const item of byOutput.keys()) visit(item);
}

validateRecipes(ALL_RECIPES);

export const RECIPES_BY_OUTPUT = buildRecipesByOutput(ALL_RECIPES);

/** Quest name -> items whose recipes require it, for the "your quests" toggle UI. */
export const QUEST_ITEMS: Record<string, string[]> = (() => {
  const byQuest = new Map<string, Set<string>>();
  for (const r of ALL_RECIPES) {
    if (!r.quest) continue;
    const items = byQuest.get(r.quest) ?? new Set<string>();
    for (const out of r.outputs) items.add(out.item);
    byQuest.set(r.quest, items);
  }
  return Object.fromEntries([...byQuest.entries()].map(([q, items]) => [q, [...items]]));
})();

export const ALL_QUESTS: string[] = Object.keys(QUEST_ITEMS).sort();
