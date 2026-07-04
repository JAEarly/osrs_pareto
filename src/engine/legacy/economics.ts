// Legacy economics — frozen reference implementation for the parity test.

import { Recipe, recipeXp } from './recipes';
import {
  BarSource,
  barCost,
  ORE_REQUIREMENTS,
  SMELT_TICKS_PER_BAR,
  SMITH_TICKS_PER_ITEM,
  SMELT_XP_PER_BAR,
  MINE_TICKS_PER_ORE,
} from './constants';
import { PriceInfo } from '../../lib/prices';

const TICKS_PER_HOUR = 6000; // 3600s / 0.6s per tick

/** Items with fewer than this many low-price (sell-side) trades in the last 5 minutes are hard to sell at the listed price. */
export const LOW_VOLUME_THRESHOLD = 10;

export interface OreCost {
  name: string;
  qty: number;
  price: number; // gp per unit
}

export interface Result {
  name: string;
  barName: string;
  barCount: number;
  barUnitCost: number; // gp per bar (or ore-equivalent cost; 0 if mined)
  oreCosts?: OreCost[]; // per-ore breakdown, present for smelt/mine sources
  source: BarSource;
  outputQty: number; // items produced per smithing action
  profit: number;    // gp/hr
  xp: number;        // xp/hr
  sellPrice: number; // gp per item (low price)
  volume: number;    // low-price (sell-side) trades in the last 5 minutes
}

export function evaluate(
  recipes: Recipe[],
  source: BarSource,
  nameToId: Map<string, number>,
  latest: Map<number, PriceInfo>,
): Result[] {
  const results: Result[] = [];

  for (const recipe of recipes) {
    const bCost = barCost(recipe.barName, source, nameToId, latest);
    if (bCost == null) continue;

    let oreCosts: OreCost[] | undefined;
    if (source === 'smelt' || source === 'mine') {
      const ores = ORE_REQUIREMENTS[recipe.barName] ?? [];
      oreCosts = [];
      for (const [ore, qty] of ores) {
        const oreId = nameToId.get(ore);
        const info = oreId != null ? latest.get(oreId) : undefined;
        if (source === 'smelt' && info?.high == null) continue;
        oreCosts.push({ name: ore, qty, price: info?.high ?? 0 });
      }
    }

    const itemId = nameToId.get(recipe.name);
    if (itemId == null) continue;
    const itemInfo = latest.get(itemId);
    const itemSell = itemInfo?.low;
    if (itemSell == null) continue;

    const revenue = itemSell * recipe.outputQty;
    const cost = bCost * recipe.barCount;
    const cycleProfit = revenue - cost;

    let cycleXp = recipeXp(recipe);
    if (source === 'smelt' || source === 'mine') {
      cycleXp += (SMELT_XP_PER_BAR[recipe.barName] ?? 0) * recipe.barCount;
    }

    let cycleTicks = SMITH_TICKS_PER_ITEM;
    if (source === 'smelt' || source === 'mine') {
      cycleTicks += recipe.barCount * SMELT_TICKS_PER_BAR;
    }
    if (source === 'mine') {
      const ores = ORE_REQUIREMENTS[recipe.barName] ?? [];
      const mineTicksPerCycle = ores.reduce(
        (sum, [ore, qty]) => sum + (MINE_TICKS_PER_ORE[ore] ?? 0) * qty,
        0,
      );
      cycleTicks += mineTicksPerCycle * recipe.barCount;
    }

    const cyclesPerHour = TICKS_PER_HOUR / cycleTicks;
    results.push({
      name: recipe.name,
      barName: recipe.barName,
      barCount: recipe.barCount,
      barUnitCost: bCost,
      oreCosts,
      source,
      outputQty: recipe.outputQty,
      profit: cycleProfit * cyclesPerHour,
      xp: cycleXp * cyclesPerHour,
      sellPrice: itemSell,
      volume: itemInfo?.lowVolume ?? 0,
    });
  }

  return results;
}
