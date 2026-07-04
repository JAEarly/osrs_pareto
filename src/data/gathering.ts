// Gathering — zero-input recipes. Ticks are optimistic per-resource averages
// at a good spot with a top-tier tool and no competition.

import { Recipe } from './schema';

function mine(ore: string, level: number, xp: number, ticks: number): Recipe {
  return {
    id: `mine:${ore}`,
    name: `Mine ${ore}`,
    skill: 'mining',
    inputs: [],
    outputs: [{ item: ore, qty: 1 }],
    xp: { mining: xp },
    levels: { mining: level },
    ticks,
  };
}

export const GATHERING_RECIPES: Recipe[] = [
  // Mining (rune pickaxe, good spot) — ticks migrated from lib/prices.ts MINE_TICKS_PER_ORE
  mine('Copper ore',      1,  17.5,  3),
  mine('Tin ore',         1,  17.5,  3),
  mine('Iron ore',       15,  35.0,  3),
  mine('Coal',           30,  50.0,  4),
  mine('Mithril ore',    55,  80.0,  6),
  mine('Adamantite ore', 70,  95.0,  6),
  mine('Runite ore',     85, 125.0, 50),
];
