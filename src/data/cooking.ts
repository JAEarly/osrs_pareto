// Cooking — burn chance modelled per recipe (see BurnInfo in engine/model.ts):
// linear from ~60% at level 1 to 0% at the stop-burn level, with a separate
// stop level when cooking gauntlets help. Stop levels are the standard-range
// column of https://oldschool.runescape.wiki/w/Cooking/Burn_level (fire value
// where the range gives no benefit); 100 means the food still burns at 99.
// Assembly-only steps (adding a topping) never fail and carry no burn info.

import { Recipe } from './schema';

/** Cook one raw item into its cooked form, 4 ticks. */
function cook(
  raw: string, cooked: string, level: number, xp: number,
  stop: number, stopGauntlets?: number, quest?: string,
): Recipe {
  return {
    id: `cook:${cooked}`,
    name: `Cook ${cooked}`,
    skill: 'cooking',
    inputs: [{ item: raw, qty: 1 }],
    outputs: [{ item: cooked, qty: 1 }],
    xp: { cooking: xp },
    levels: { cooking: level },
    ticks: 4,
    burn: { stop, stopGauntlets },
    quest,
  };
}

function combine(
  output: string, level: number, xp: number,
  inputs: [string, number][],
  opts: { ticks?: number; name?: string; stop?: number; stopGauntlets?: number } = {},
): Recipe {
  const { ticks = 4, name = `Make ${output}`, stop, stopGauntlets } = opts;
  return {
    id: `cook:${output}`,
    name,
    skill: 'cooking',
    inputs: inputs.map(([item, qty]) => ({ item, qty })),
    outputs: [{ item: output, qty: 1 }],
    xp: { cooking: xp },
    levels: { cooking: level },
    ticks,
    burn: stop != null ? { stop, stopGauntlets } : undefined,
  };
}

export const COOKING_RECIPES: Recipe[] = [
  // Fish
  cook('Raw shrimps',    'Shrimps',           1,  30,  34),
  cook('Raw sardine',    'Sardine',           1,  40,  38),
  cook('Raw anchovies',  'Anchovies',         1,  30,  34),
  cook('Raw mackerel',   'Mackerel',         10,  60,  45),
  cook('Raw herring',    'Herring',           5,  50,  41),
  cook('Raw trout',      'Trout',            15,  70,  49),
  cook('Raw cod',        'Cod',              18,  75,  49),
  cook('Raw pike',       'Pike',             20,  80,  54),
  cook('Raw salmon',     'Salmon',           25,  90,  58),
  cook('Raw tuna',       'Tuna',             30, 100,  63),
  cook('Raw karambwan',  'Cooked karambwan', 30, 190,  99, undefined, 'Tai Bwo Wannai Trio'), // gauntlets don't help; quest (+ Karamja gloves 3) removes poison chance
  cook('Raw bass',       'Bass',             43, 130,  79),
  cook('Raw lobster',    'Lobster',          40, 120,  74, 64),
  cook('Raw swordfish',  'Swordfish',        45, 140,  80),
  cook('Raw catfish',    'Catfish',          46,  43,  78), // Camdozaal preparation table
  cook('Raw monkfish',   'Monkfish',         62, 150,  90, 86),
  cook('Raw shark',      'Shark',            80, 210, 100, 94),
  cook('Raw sea turtle', 'Sea turtle',       82, 211.3, 100),
  cook('Raw anglerfish', 'Anglerfish',       84, 230, 100, 97),
  cook('Raw dark crab',  'Dark crab',        90, 215, 100),
  cook('Raw manta ray',  'Manta ray',        91, 216.3, 100),

  // Meat, poultry, game
  cook('Raw beef',           'Cooked meat',      1,  30, 34),
  cook('Raw chicken',        'Cooked chicken',   1,  30, 34),
  cook('Raw rabbit',         'Cooked rabbit',    1,  30, 34),
  cook('Skewered bird meat', 'Roast bird meat', 11,  62.5, 99),
  cook('Skewered rabbit',    'Roast rabbit',    16,  72.5, 99),

  // Wine — famously fast xp; 2 ticks per jug with make-all. "Burning" here is
  // making a jug of bad wine, which stops at 68.
  combine('Jug of wine', 35, 200, [['Jug of water', 1], ['Grapes', 1]],
    { ticks: 2, name: 'Ferment jug of wine', stop: 68 }),

  // Pizzas — only baking the plain pizza can burn; toppings never fail.
  // Pizza base itself is a no-xp, no-burn dough assembly (pot of flour +
  // water), so it's offered as a craftable alternative to buying it.
  combine('Pizza base', 35, 0, [['Pot of flour', 1], ['Bowl of water', 1]], { name: 'Make pizza base' }),
  combine('Plain pizza',     35, 143, [['Pizza base', 1], ['Tomato', 1], ['Cheese', 1]], { stop: 68 }),
  combine('Meat pizza',      45,  26, [['Plain pizza', 1], ['Cooked meat', 1]], { ticks: 2, name: 'Add meat to pizza' }),
  combine('Anchovy pizza',   55,  39, [['Plain pizza', 1], ['Anchovies', 1]], { ticks: 2, name: 'Add anchovies to pizza' }),
  combine('Pineapple pizza', 65,  45, [['Plain pizza', 1], ['Pineapple ring', 1]], { ticks: 2, name: 'Add pineapple to pizza' }),

  // Bread & cakes
  cook('Bread dough', 'Bread', 1, 40, 38),
  combine('Cake', 40, 180, [['Egg', 1], ['Bucket of milk', 1], ['Pot of flour', 1]], { stop: 74 }),
  combine('Chocolate cake', 50, 30, [['Cake', 1], ['Chocolate bar', 1]], { ticks: 2, name: 'Add chocolate to cake' }),

  // Pies — pie shell (pastry dough + pie dish) treated as a bought GE input,
  // same simplification the pizza chain uses for "Pizza base".
  combine('Redberry pie',   10,  78, [['Pie shell', 1], ['Redberries', 1]], { stop: 45 }),
  combine('Meat pie',       20, 110, [['Pie shell', 1], ['Cooked meat', 1]], { stop: 54 }),
  combine('Apple pie',      30, 130, [['Pie shell', 1], ['Cooking apple', 1]], { stop: 63 }),
  combine('Garden pie',     34, 138, [['Pie shell', 1], ['Tomato', 1], ['Onion', 1], ['Cabbage', 1]], { stop: 68 }),
  combine('Fish pie',       47, 164, [['Pie shell', 1], ['Raw trout', 1], ['Raw cod', 1], ['Potato', 1]], { stop: 74 }),
  combine('Botanical pie',  52, 180, [['Pie shell', 1], ['Golovanova fruit top', 1]], { stop: 84 }),
  combine('Mushroom pie',   60, 200, [['Pie shell', 1], ['Sulliuscep cap', 1]], { stop: 89 }),
  combine('Wild pie',       85, 240, [['Pie shell', 1], ['Raw bear meat', 1], ['Raw chompy', 1], ['Raw rabbit', 1]], { stop: 100 }),
  combine('Summer pie',     95, 260, [['Pie shell', 1], ['Strawberry', 1], ['Watermelon', 1], ['Cooking apple', 1]], { stop: 100 }),

  // Stews & curry
  combine('Stew',  25, 117, [['Bowl of water', 1], ['Potato', 1], ['Cooked meat', 1]], { stop: 58 }),
  combine('Curry', 60, 280, [['Bowl of water', 1], ['Potato', 1], ['Cooked meat', 1], ['Spice', 1]], { stop: 74 }),
];
