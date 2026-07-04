// Legacy smithing constants — extracted from lib/prices.ts when it became a
// pure API layer. Used only by the parity test as a frozen reference.

import { PriceInfo } from '../../lib/prices';

export type BarSource = 'buy' | 'smelt' | 'mine';

export const SMELT_TICKS_PER_BAR = 5;
export const SMITH_TICKS_PER_ITEM = 5;

// XP gained per bar smelted. Iron assumes ring of forging (100% success).
export const SMELT_XP_PER_BAR: Record<string, number> = {
  'Bronze bar':     6.2,
  'Iron bar':       12.5,
  'Steel bar':      17.5,
  'Mithril bar':    30.0,
  'Adamantite bar': 37.5,
  'Runite bar':     50.0,
};

// Ticks to mine one unit of each ore (rune pickaxe, good spot).
export const MINE_TICKS_PER_ORE: Record<string, number> = {
  'Copper ore':     3,
  'Tin ore':        3,
  'Iron ore':       3,
  'Coal':           4,
  'Mithril ore':    6,
  'Adamantite ore': 6,
  'Runite ore':    50,
};

// Ores required to smelt one bar.
export const ORE_REQUIREMENTS: Record<string, [string, number][]> = {
  'Bronze bar':     [['Copper ore', 1], ['Tin ore', 1]],
  'Iron bar':       [['Iron ore', 1]],
  'Steel bar':      [['Iron ore', 1], ['Coal', 2]],
  'Mithril bar':    [['Mithril ore', 1], ['Coal', 4]],
  'Adamantite bar': [['Adamantite ore', 1], ['Coal', 6]],
  'Runite bar':     [['Runite ore', 1], ['Coal', 8]],
};

/** Cost to acquire one bar (gp). Returns null if price data is missing. */
export function barCost(
  barName: string,
  source: BarSource,
  nameToId: Map<string, number>,
  latest: Map<number, PriceInfo>,
): number | null {
  if (source === 'buy') {
    const id = nameToId.get(barName);
    if (id == null) return null;
    return latest.get(id)?.high ?? null;
  }
  if (source === 'mine') return 0;

  // smelt: sum ore buy prices
  const ores = ORE_REQUIREMENTS[barName];
  if (!ores) return null;
  let total = 0;
  for (const [ore, qty] of ores) {
    const id = nameToId.get(ore);
    if (id == null) return null;
    const price = latest.get(id)?.high;
    if (price == null) return null;
    total += price * qty;
  }
  return total;
}
