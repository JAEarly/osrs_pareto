// Gathering — zero-input recipes. Ticks are optimistic per-resource averages
// at a good spot with a top-tier tool and no competition.

import { Recipe } from './schema';

function gather(
  prefix: string, verb: string, skill: 'mining' | 'fishing' | 'woodcutting',
) {
  return (item: string, level: number, xp: number, ticks: number): Recipe => ({
    id: `${prefix}:${item}`,
    name: `${verb} ${item}`,
    skill,
    inputs: [],
    outputs: [{ item, qty: 1 }],
    xp: { [skill]: xp },
    levels: { [skill]: level },
    ticks,
  });
}

const mine = gather('mine', 'Mine', 'mining');
const fish = gather('fish', 'Catch', 'fishing');
const chop = gather('chop', 'Chop', 'woodcutting');

/**
 * Zero-skill acquisition: combat drops, filling a container at a water
 * source, etc. No xp, no level requirement, no assigned skill (so it won't
 * show up on any skill-browse page). Not used for farming produce (e.g.
 * Potato) — real growth-cycle timers don't fit this per-tick action model.
 */
function free(name: string, item: string, ticks: number): Recipe {
  return {
    id: `free:${item}`,
    name,
    inputs: [],
    outputs: [{ item, qty: 1 }],
    xp: {},
    levels: {},
    ticks,
  };
}

export const GATHERING_RECIPES: Recipe[] = [
  // Free (no skill, no xp)
  free('Kill cow',            'Raw beef',        5),
  free('Fill bowl of water',  'Bowl of water',   2),

  // Mining (rune pickaxe, good spot)
  mine('Copper ore',      1,  17.5,  3),
  mine('Tin ore',         1,  17.5,  3),
  mine('Iron ore',       15,  35.0,  3),
  mine('Silver ore',     20,  40.0,  5),
  mine('Coal',           30,  50.0,  4),
  mine('Gold ore',       40,  65.0, 10),
  mine('Mithril ore',    55,  80.0,  6),
  mine('Adamantite ore', 70,  95.0,  6),
  mine('Runite ore',     85, 125.0, 50),

  // Fishing (best method per fish; ticks = avg per catch)
  fish('Raw shrimps',     1,  10,  5),
  fish('Raw sardine',     5,  20,  5),
  fish('Raw herring',    10,  30,  5),
  fish('Raw anchovies',  15,  40,  6),
  fish('Raw trout',      20,  50,  4),
  fish('Raw pike',       25,  60,  6),
  fish('Raw salmon',     30,  70,  4),
  fish('Raw tuna',       35,  80, 25),
  fish('Raw lobster',    40,  90, 40),
  fish('Raw swordfish',  50, 100, 30),
  fish('Raw monkfish',   62, 120, 26),
  fish('Raw karambwan',  65,  50, 18),
  fish('Raw shark',      76, 110, 45),
  fish('Raw anglerfish', 82, 120, 60),

  // Woodcutting (dragon axe, good trees)
  chop('Logs',            1,  25.0,  4),
  chop('Oak logs',       15,  37.5,  5),
  chop('Willow logs',    30,  67.5,  6),
  chop('Teak logs',      35,  85.0,  6),
  chop('Maple logs',     45, 100.0,  8),
  chop('Mahogany logs',  50, 125.0,  8),
  chop('Yew logs',       60, 175.0, 15),
  chop('Magic logs',     75, 250.0, 40),
];
