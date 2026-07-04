// Strategy enumeration — all alternative ways to produce each craftable item.
// Price- and level-independent: computed once per app load; evaluation and
// level gating are cheap passes over the precomputed trees.

import { Acquisition, ActionNode, Recipe, Strategy } from './model';

const MAX_DEPTH = 6;
const MAX_OPTIONS_PER_ITEM = 64;

export function buildRecipesByOutput(recipes: Recipe[]): Map<string, Recipe[]> {
  const byOutput = new Map<string, Recipe[]>();
  for (const recipe of recipes) {
    for (const out of recipe.outputs) {
      const list = byOutput.get(out.item);
      if (list) list.push(recipe);
      else byOutput.set(out.item, [recipe]);
    }
  }
  return byOutput;
}

function outputQty(recipe: Recipe, item: string): number {
  const out = recipe.outputs.find(o => o.item === item);
  return out ? out.qty : 0;
}

function cartesian<T>(lists: T[][]): T[][] {
  return lists.reduce<T[][]>(
    (acc, list) => acc.flatMap(combo => list.map(x => [...combo, x])),
    [[]],
  );
}

/**
 * All ways to obtain `qtyNeeded` of `item`: buy it, or run any recipe that
 * outputs it (recursing over that recipe's inputs). Recipe graph is validated
 * as a DAG at data-load time; depth/option caps are belt-and-braces only.
 */
function acquisitionsFor(
  item: string,
  qtyNeeded: number,
  byOutput: Map<string, Recipe[]>,
  depth: number,
): Acquisition[] {
  const options: Acquisition[] = [{ kind: 'buy', item, qty: qtyNeeded }];
  if (depth >= MAX_DEPTH) return options;

  for (const recipe of byOutput.get(item) ?? []) {
    const outQty = outputQty(recipe, item);
    if (outQty <= 0) continue;
    const runs = qtyNeeded / outQty;

    if (recipe.inputs.length === 0) {
      options.push({ kind: 'gather', recipe, runs });
      continue;
    }

    const inputOptionLists = recipe.inputs.map(inp =>
      acquisitionsFor(inp.item, inp.qty * runs, byOutput, depth + 1),
    );
    for (const combo of cartesian(inputOptionLists)) {
      options.push({ kind: 'craft', recipe, runs, inputs: combo });
      if (options.length >= MAX_OPTIONS_PER_ITEM) {
        console.warn(`Option cap hit for ${item}`);
        return options;
      }
    }
  }
  return options;
}

export function acquisitionKey(a: Acquisition): string {
  switch (a.kind) {
    case 'buy':    return `buy:${a.item}`;
    case 'gather': return a.recipe.id;
    case 'craft':  return `${a.recipe.id}(${a.inputs.map(acquisitionKey).join('+')})`;
  }
}

/**
 * All full strategies whose end product is `item`. One root action = one
 * cycle (root runs = 1), so inputs are scaled per action, not per unit.
 * Buying the item itself is not a strategy — only making it is.
 */
export function enumerateStrategiesForItem(
  item: string,
  byOutput: Map<string, Recipe[]>,
): Strategy[] {
  const roots: ActionNode[] = [];
  for (const recipe of byOutput.get(item) ?? []) {
    if (outputQty(recipe, item) <= 0) continue;

    if (recipe.inputs.length === 0) {
      roots.push({ kind: 'gather', recipe, runs: 1 });
      continue;
    }

    const inputOptionLists = recipe.inputs.map(inp =>
      acquisitionsFor(inp.item, inp.qty, byOutput, 1),
    );
    for (const combo of cartesian(inputOptionLists)) {
      roots.push({ kind: 'craft', recipe, runs: 1, inputs: combo });
    }
  }
  return roots.map(root => ({ targetItem: item, root, key: acquisitionKey(root) }));
}

/** Every strategy for every producible item. */
export function enumerateAllStrategies(recipes: Recipe[]): Strategy[] {
  const byOutput = buildRecipesByOutput(recipes);
  const strategies: Strategy[] = [];
  for (const item of byOutput.keys()) {
    strategies.push(...enumerateStrategiesForItem(item, byOutput));
  }
  return strategies;
}
