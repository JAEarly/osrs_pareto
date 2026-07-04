// Cooking — assumes 0% burn (high level / cooking gauntlets) and a range.

import { Recipe } from './schema';

/** Cook one raw item into its cooked form, 4 ticks. */
function cook(raw: string, cooked: string, level: number, xp: number): Recipe {
  return {
    id: `cook:${cooked}`,
    name: `Cook ${cooked}`,
    skill: 'cooking',
    inputs: [{ item: raw, qty: 1 }],
    outputs: [{ item: cooked, qty: 1 }],
    xp: { cooking: xp },
    levels: { cooking: level },
    ticks: 4,
  };
}

function combine(
  output: string, level: number, xp: number,
  inputs: [string, number][], ticks = 4, name = `Make ${output}`,
): Recipe {
  return {
    id: `cook:${output}`,
    name,
    skill: 'cooking',
    inputs: inputs.map(([item, qty]) => ({ item, qty })),
    outputs: [{ item: output, qty: 1 }],
    xp: { cooking: xp },
    levels: { cooking: level },
    ticks,
  };
}

export const COOKING_RECIPES: Recipe[] = [
  // Fish
  cook('Raw shrimps',    'Shrimps',           1,  30),
  cook('Raw sardine',    'Sardine',           1,  40),
  cook('Raw anchovies',  'Anchovies',         1,  30),
  cook('Raw herring',    'Herring',           5,  50),
  cook('Raw trout',      'Trout',            15,  70),
  cook('Raw pike',       'Pike',             20,  80),
  cook('Raw salmon',     'Salmon',           25,  90),
  cook('Raw tuna',       'Tuna',             30, 100),
  cook('Raw karambwan',  'Cooked karambwan', 30, 190),
  cook('Raw lobster',    'Lobster',          40, 120),
  cook('Raw swordfish',  'Swordfish',        45, 140),
  cook('Raw monkfish',   'Monkfish',         62, 150),
  cook('Raw shark',      'Shark',            80, 210),
  cook('Raw anglerfish', 'Anglerfish',       84, 230),

  // Wine — famously fast xp; 2 ticks per jug with make-all
  combine('Jug of wine', 35, 200, [['Jug of water', 1], ['Grapes', 1]], 2, 'Ferment jug of wine'),

  // Pizzas
  combine('Plain pizza',     35, 143, [['Pizza base', 1], ['Tomato', 1], ['Cheese', 1]]),
  combine('Meat pizza',      45,  26, [['Plain pizza', 1], ['Cooked meat', 1]], 2, 'Add meat to pizza'),
  combine('Anchovy pizza',   55,  39, [['Plain pizza', 1], ['Anchovies', 1]], 2, 'Add anchovies to pizza'),
  combine('Pineapple pizza', 65,  45, [['Plain pizza', 1], ['Pineapple ring', 1]], 2, 'Add pineapple to pizza'),
];
