// Strategy evaluation — turn enumerated strategies into gp/hr and xp/hr
// using live GE prices. Pure functions of (strategies, prices).

import {
  Acquisition,
  ActionNode,
  EvaluatedStrategy,
  Recipe,
  RouteLabel,
  Skill,
  Strategy,
} from './model';
import { actionSuccess, EvalContext } from './burn';
import { PriceInfo } from '../lib/prices';

export type { EvalContext } from './burn';

export const TICKS_PER_HOUR = 6000; // 3600s / 0.6s per tick

/** GE sale tax: 2% per item, rounded down (items under 50 gp pay 0). */
export const GE_TAX_RATE = 0.02;

export function saleTaxPerItem(price: number): number {
  return Math.floor(price * GE_TAX_RATE);
}

/** Items with fewer than this many combined instant-buy/instant-sell trades in the last 5 minutes are hard to trade at the listed price. */
export const LOW_VOLUME_THRESHOLD = 10;

/**
 * Walk a strategy tree applying burn expected values. `visit` receives every
 * node with its scale factor: for action nodes the expected attempts per
 * cycle, for buy leaves the multiplier on the stored qty. An intermediate
 * burnable cook is re-attempted until its parent's demand is met (attempts =
 * runs / success); the root is a single attempt whose output scales down
 * instead, so both framings agree per cycle. Pre-order: parent before inputs.
 */
export function walkExpected(
  root: ActionNode,
  ctx: EvalContext,
  visit: (node: Acquisition, factor: number, success: number) => void,
): void {
  const walk = (node: Acquisition, mult: number, isRoot: boolean) => {
    if (node.kind === 'buy') {
      visit(node, mult, 1);
      return;
    }
    const success = actionSuccess(node.recipe, ctx);
    const attempts = isRoot ? node.runs * mult : (node.runs * mult) / success;
    visit(node, attempts, success);
    if (node.kind === 'craft') {
      for (const input of node.inputs) walk(input, attempts / node.runs, false);
    }
  };
  walk(root, 1, true);
}

export function evaluateStrategy(
  strategy: Strategy,
  nameToId: Map<string, number>,
  latest: Map<number, PriceInfo>,
  ctx: EvalContext,
): EvaluatedStrategy | null {
  let ticks = 0;
  let cost = 0;
  const xp: Partial<Record<Skill, number>> = {};
  const levels: Partial<Record<Skill, number>> = {};
  const quests = new Set<string>();
  const byproducts = new Map<string, number>(); // e.g. crushed gems from failed cuts
  let hasBuy = false;
  let hasGather = false;
  let priced = true; // false once a bought input has no GE price

  walkExpected(strategy.root, ctx, (node, factor, success) => {
    if (node.kind === 'buy') {
      const id = nameToId.get(node.item);
      const price = id != null ? latest.get(id)?.high : undefined;
      if (price == null) {
        priced = false;
        return;
      }
      cost += price * node.qty * factor;
      hasBuy = true;
      return;
    }
    ticks += node.recipe.ticks * factor;
    if (node.recipe.fee) cost += node.recipe.fee * factor;
    for (const [skill, amount] of Object.entries(node.recipe.xp) as [Skill, number][]) {
      xp[skill] = (xp[skill] ?? 0) + amount * factor * success; // burnt/crushed attempts give no normal xp
    }
    if (node.recipe.crush) {
      const failFactor = factor * (1 - success);
      xp.crafting = (xp.crafting ?? 0) + node.recipe.crush.xp * failFactor;
      const { item, qty } = node.recipe.crush.output;
      byproducts.set(item, (byproducts.get(item) ?? 0) + qty * failFactor);
    }
    for (const [skill, lvl] of Object.entries(node.recipe.levels) as [Skill, number][]) {
      levels[skill] = Math.max(levels[skill] ?? 1, lvl);
    }
    if (node.recipe.quest) quests.add(node.recipe.quest);
    if (node.kind === 'gather') hasGather = true;
  });
  if (!priced) return null;

  // Byproducts (e.g. crushed gems) are worth whatever the GE will pay, or
  // nothing if unpriced/untradeable — never blocks pricing of the strategy.
  let byproductRevenue = 0;
  for (const [item, qty] of byproducts) {
    const id = nameToId.get(item);
    const price = id != null ? latest.get(id)?.low : undefined;
    if (price != null) byproductRevenue += (price - saleTaxPerItem(price)) * qty;
  }

  const itemId = nameToId.get(strategy.targetItem);
  const itemInfo = itemId != null ? latest.get(itemId) : undefined;
  if (itemInfo == null || itemInfo.low == null) return null;
  const sellPrice = itemInfo.low;

  const outQty =
    strategy.root.recipe.outputs.find(o => o.item === strategy.targetItem)?.qty ?? 0;
  const rootSuccess = actionSuccess(strategy.root.recipe, ctx);
  const netPerItem = sellPrice - saleTaxPerItem(sellPrice);
  const cycleRevenue = netPerItem * outQty * strategy.root.runs * rootSuccess + byproductRevenue;
  const cyclesPerHour = TICKS_PER_HOUR / ticks;

  const xpPerHour: Partial<Record<Skill, number>> = {};
  for (const [skill, amount] of Object.entries(xp) as [Skill, number][]) {
    xpPerHour[skill] = amount * cyclesPerHour;
  }

  const routeLabel: RouteLabel = hasBuy
    ? (hasGather ? 'Buy or gather' : 'Only buy')
    : 'Gather everything';

  return {
    ...strategy,
    cycleTicks: ticks,
    cycleCost: cost,
    cycleRevenue,
    profitPerHour: (cycleRevenue - cost) * cyclesPerHour,
    xpPerHour,
    levelReqs: levels,
    questReqs: [...quests],
    sellPrice,
    volume: itemInfo.lowVolume + itemInfo.highVolume,
    routeLabel,
    actionSuccess: rootSuccess,
  };
}

export function evaluateStrategies(
  strategies: Strategy[],
  nameToId: Map<string, number>,
  latest: Map<number, PriceInfo>,
  ctx: EvalContext,
): EvaluatedStrategy[] {
  const results: EvaluatedStrategy[] = [];
  for (const s of strategies) {
    const evaluated = evaluateStrategy(s, nameToId, latest, ctx);
    if (evaluated) results.push(evaluated);
  }
  return results;
}

/** A strategy is available iff the user meets every level requirement in its tree. */
export function meetsLevels(
  reqs: Partial<Record<Skill, number>>,
  userLevels: Record<Skill, number>,
): boolean {
  return (Object.entries(reqs) as [Skill, number][]).every(
    ([skill, lvl]) => (userLevels[skill] ?? 1) >= lvl,
  );
}

/** A strategy is available iff every quest its tree requires is marked completed. */
export function meetsQuests(
  reqs: string[],
  completedQuests: ReadonlySet<string>,
): boolean {
  return reqs.every(q => completedQuests.has(q));
}

export interface ShoppingLine {
  item: string;
  qty: number;       // per cycle
  unitPrice: number; // gp, GE high
}

export interface Step {
  recipe: Recipe;
  runs: number;    // expected attempts per cycle (includes re-cooks after burns)
  success: number; // success chance of one attempt (1 unless burnable)
}

/** Ordered action list for a strategy: gather/craft leaves first, final action last. */
export function stepList(strategy: Strategy, ctx: EvalContext): Step[] {
  const visited: { node: Extract<Acquisition, { kind: 'craft' | 'gather' }>; factor: number; success: number }[] = [];
  walkExpected(strategy.root, ctx, (node, factor, success) => {
    if (node.kind !== 'buy') visited.push({ node, factor, success });
  });
  // walkExpected is pre-order (root first); reversing puts every action after
  // the actions that produce its inputs.
  const steps: Step[] = [];
  const byRecipe = new Map<string, Step>();
  for (const { node, factor, success } of visited.reverse()) {
    const existing = byRecipe.get(node.recipe.id);
    if (existing) {
      existing.runs += factor;
    } else {
      const step = { recipe: node.recipe, runs: factor, success };
      byRecipe.set(node.recipe.id, step);
      steps.push(step);
    }
  }
  return steps;
}

export interface GatherLine {
  item: string;
  qty: number; // per cycle
}

/** Aggregated gather nodes of a strategy — what you collect yourself per cycle. */
export function gatherList(strategy: Strategy, ctx: EvalContext): GatherLine[] {
  const lines = new Map<string, GatherLine>();
  walkExpected(strategy.root, ctx, (node, factor) => {
    if (node.kind !== 'gather') return;
    for (const out of node.recipe.outputs) {
      const qty = out.qty * factor;
      const line = lines.get(out.item);
      if (line) line.qty += qty;
      else lines.set(out.item, { item: out.item, qty });
    }
  });
  return [...lines.values()];
}

/** Aggregated buy leaves of a strategy — the per-cycle shopping list. */
export function shoppingList(
  strategy: Strategy,
  nameToId: Map<string, number>,
  latest: Map<number, PriceInfo>,
  ctx: EvalContext,
): ShoppingLine[] {
  const lines = new Map<string, ShoppingLine>();
  walkExpected(strategy.root, ctx, (node, factor) => {
    if (node.kind !== 'buy') return;
    const id = nameToId.get(node.item);
    const price = id != null ? latest.get(id)?.high ?? 0 : 0;
    const qty = node.qty * factor;
    const line = lines.get(node.item);
    if (line) line.qty += qty;
    else lines.set(node.item, { item: node.item, qty, unitPrice: price });
  });
  return [...lines.values()];
}
