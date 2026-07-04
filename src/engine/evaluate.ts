// Strategy evaluation — turn enumerated strategies into gp/hr and xp/hr
// using live GE prices. Pure functions of (strategies, prices).

import {
  Acquisition,
  EvaluatedStrategy,
  Recipe,
  RouteLabel,
  Skill,
  Strategy,
} from './model';
import { PriceInfo } from '../lib/prices';

export const TICKS_PER_HOUR = 6000; // 3600s / 0.6s per tick

/** GE sale tax: 2% per item, rounded down (items under 50 gp pay 0). */
export const GE_TAX_RATE = 0.02;

export function saleTaxPerItem(price: number): number {
  return Math.floor(price * GE_TAX_RATE);
}

/** Items with fewer than this many low-price (sell-side) trades in the last 5 minutes are hard to sell at the listed price. */
export const LOW_VOLUME_THRESHOLD = 10;

interface Accum {
  ticks: number;
  cost: number;
  xp: Partial<Record<Skill, number>>;
  levels: Partial<Record<Skill, number>>;
  hasBuy: boolean;
  hasGather: boolean;
}

/** Walk the tree; returns false if a bought input has no GE price. */
function accumulate(
  node: Acquisition,
  acc: Accum,
  nameToId: Map<string, number>,
  latest: Map<number, PriceInfo>,
): boolean {
  if (node.kind === 'buy') {
    const id = nameToId.get(node.item);
    const price = id != null ? latest.get(id)?.high : undefined;
    if (price == null) return false;
    acc.cost += price * node.qty;
    acc.hasBuy = true;
    return true;
  }

  acc.ticks += node.recipe.ticks * node.runs;
  if (node.recipe.fee) acc.cost += node.recipe.fee * node.runs;
  for (const [skill, xp] of Object.entries(node.recipe.xp) as [Skill, number][]) {
    acc.xp[skill] = (acc.xp[skill] ?? 0) + xp * node.runs;
  }
  for (const [skill, lvl] of Object.entries(node.recipe.levels) as [Skill, number][]) {
    acc.levels[skill] = Math.max(acc.levels[skill] ?? 1, lvl);
  }
  if (node.kind === 'gather') {
    acc.hasGather = true;
    return true;
  }
  return node.inputs.every(input => accumulate(input, acc, nameToId, latest));
}

export function evaluateStrategy(
  strategy: Strategy,
  nameToId: Map<string, number>,
  latest: Map<number, PriceInfo>,
): EvaluatedStrategy | null {
  const acc: Accum = { ticks: 0, cost: 0, xp: {}, levels: {}, hasBuy: false, hasGather: false };
  if (!accumulate(strategy.root, acc, nameToId, latest)) return null;

  const itemId = nameToId.get(strategy.targetItem);
  const itemInfo = itemId != null ? latest.get(itemId) : undefined;
  if (itemInfo == null || itemInfo.low == null) return null;
  const sellPrice = itemInfo.low;

  const outQty =
    strategy.root.recipe.outputs.find(o => o.item === strategy.targetItem)?.qty ?? 0;
  const netPerItem = sellPrice - saleTaxPerItem(sellPrice);
  const cycleRevenue = netPerItem * outQty * strategy.root.runs;
  const cyclesPerHour = TICKS_PER_HOUR / acc.ticks;

  const xpPerHour: Partial<Record<Skill, number>> = {};
  for (const [skill, xp] of Object.entries(acc.xp) as [Skill, number][]) {
    xpPerHour[skill] = xp * cyclesPerHour;
  }

  const routeLabel: RouteLabel = acc.hasBuy
    ? (acc.hasGather ? 'Mixed' : 'Buy inputs')
    : (strategy.root.kind === 'gather' ? 'Gather & sell' : 'Gather everything');

  return {
    ...strategy,
    cycleTicks: acc.ticks,
    cycleCost: acc.cost,
    cycleRevenue,
    profitPerHour: (cycleRevenue - acc.cost) * cyclesPerHour,
    xpPerHour,
    levelReqs: acc.levels,
    sellPrice,
    volume: itemInfo.lowVolume,
    routeLabel,
  };
}

export function evaluateStrategies(
  strategies: Strategy[],
  nameToId: Map<string, number>,
  latest: Map<number, PriceInfo>,
): EvaluatedStrategy[] {
  const results: EvaluatedStrategy[] = [];
  for (const s of strategies) {
    const evaluated = evaluateStrategy(s, nameToId, latest);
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

export interface ShoppingLine {
  item: string;
  qty: number;       // per cycle
  unitPrice: number; // gp, GE high
}

export interface Step {
  recipe: Recipe;
  runs: number; // per cycle
}

/** Ordered action list for a strategy: gather/craft leaves first, final action last. */
export function stepList(strategy: Strategy): Step[] {
  const steps: Step[] = [];
  const byRecipe = new Map<string, Step>();
  const walk = (node: Acquisition) => {
    if (node.kind === 'buy') return;
    if (node.kind === 'craft') node.inputs.forEach(walk);
    const existing = byRecipe.get(node.recipe.id);
    if (existing) {
      existing.runs += node.runs;
    } else {
      const step = { recipe: node.recipe, runs: node.runs };
      byRecipe.set(node.recipe.id, step);
      steps.push(step);
    }
  };
  walk(strategy.root);
  return steps;
}

export interface GatherLine {
  item: string;
  qty: number; // per cycle
}

/** Aggregated gather nodes of a strategy — what you collect yourself per cycle. */
export function gatherList(strategy: Strategy): GatherLine[] {
  const lines = new Map<string, GatherLine>();
  const walk = (node: Acquisition) => {
    if (node.kind === 'buy') return;
    if (node.kind === 'gather') {
      for (const out of node.recipe.outputs) {
        const qty = out.qty * node.runs;
        const line = lines.get(out.item);
        if (line) line.qty += qty;
        else lines.set(out.item, { item: out.item, qty });
      }
      return;
    }
    node.inputs.forEach(walk);
  };
  walk(strategy.root);
  return [...lines.values()];
}

/** Aggregated buy leaves of a strategy — the per-cycle shopping list. */
export function shoppingList(
  strategy: Strategy,
  nameToId: Map<string, number>,
  latest: Map<number, PriceInfo>,
): ShoppingLine[] {
  const lines = new Map<string, ShoppingLine>();
  const walk = (node: Acquisition) => {
    if (node.kind === 'buy') {
      const id = nameToId.get(node.item);
      const price = id != null ? latest.get(id)?.high ?? 0 : 0;
      const line = lines.get(node.item);
      if (line) line.qty += node.qty;
      else lines.set(node.item, { item: node.item, qty: node.qty, unitPrice: price });
      return;
    }
    if (node.kind === 'craft') node.inputs.forEach(walk);
  };
  walk(strategy.root);
  return [...lines.values()];
}
