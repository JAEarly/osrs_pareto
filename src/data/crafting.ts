// Crafting — tanning, leather/d'hide armour, spinning, glass, gem cutting,
// jewellery, and battlestaves. Tanning is a 0-xp action with the NPC fee
// modelled as a flat gp cost per hide (Al Kharid tanner prices).
// Needles/thread: thread modelled, needle free.

import { Recipe } from './schema';

function craft(
  output: string, outQty: number, level: number, xp: number,
  inputs: [string, number][], ticks: number, name?: string,
): Recipe {
  return {
    id: `craft:${output}`,
    name: name ?? `Craft ${output}`,
    skill: 'crafting',
    inputs: inputs.map(([item, qty]) => ({ item, qty })),
    outputs: [{ item: output, qty: outQty }],
    xp: { crafting: xp },
    levels: { crafting: level },
    ticks,
  };
}

/** Soft leather item: 1 leather + 1 thread, 3 ticks. */
const leather = (output: string, level: number, xp: number) =>
  craft(output, 1, level, xp, [['Leather', 1], ['Thread', 1]], 3, `Sew ${output.toLowerCase()}`);

/** Dragonhide body/chaps/vambraces: n leathers + thread, 3 ticks. */
const dhide = (output: string, leatherKind: string, qty: number, level: number, xp: number) =>
  craft(output, 1, level, xp, [[leatherKind, qty], ['Thread', 1]], 3, `Sew ${output.toLowerCase()}`);

/** Glassblowing: 1 molten glass, 3 ticks. */
const glass = (output: string, level: number, xp: number) =>
  craft(output, 1, level, xp, [['Molten glass', 1]], 3, `Blow ${output.toLowerCase()}`);

/**
 * Cut a gem, 2 ticks. Opal, jade and red topaz can be crushed on failure —
 * see CrushInfo in engine/model.ts and https://oldschool.runescape.wiki/w/Crushed_gem
 * (success % at min level / at 99, read off the wiki's chart data).
 */
const cut = (gem: string, level: number, xp: number, crush?: [number, number, number]): Recipe => ({
  ...craft(gem, 1, level, xp, [[`Uncut ${gem.toLowerCase()}`, 1]], 2, `Cut ${gem.toLowerCase()}`),
  ...(crush && {
    crush: {
      successAtMin: crush[0],
      successAtNinetyNine: crush[1],
      xp: crush[2],
      output: { item: 'Crushed gem', qty: 1 },
    },
  }),
});

/** Gold jewellery at the furnace: gold bar (+ gem), 3 ticks. */
const jewellery = (output: string, level: number, xp: number, gem?: string) =>
  craft(output, 1, level, xp,
    gem ? [['Gold bar', 1], [gem, 1]] : [['Gold bar', 1]], 3, `Mould ${output.toLowerCase()}`);

/** String an amulet with a ball of wool, 2 ticks. */
const stringAmulet = (kind: string, level: number) =>
  craft(`${kind} amulet`, 1, level, 4,
    [[`${kind} amulet (u)`, 1], ['Ball of wool', 1]], 2, `String ${kind.toLowerCase()} amulet`);

/** Attach an elemental orb to a battlestaff, 2 ticks. */
const battlestaff = (element: string, level: number, xp: number) =>
  craft(`${element} battlestaff`, 1, level, xp,
    [['Battlestaff', 1], [`${element} orb`, 1]], 2, `Make ${element.toLowerCase()} battlestaff`);

/** Tan a hide at an NPC tanner: no xp, flat gp fee, ~2 ticks per hide. */
function tan(hide: string, output: string, fee: number): Recipe {
  return {
    id: `tan:${output}`,
    name: `Tan ${output.toLowerCase()}`,
    skill: 'crafting',
    inputs: [{ item: hide, qty: 1 }],
    outputs: [{ item: output, qty: 1 }],
    xp: {},
    levels: {},
    ticks: 2,
    fee,
  };
}

export const CRAFTING_RECIPES: Recipe[] = [
  // Tanning
  tan('Cowhide', 'Leather',       1),
  tan('Cowhide', 'Hard leather',  3),
  tan('Green dragonhide', 'Green dragon leather', 20),
  tan('Blue dragonhide',  'Blue dragon leather',  20),
  tan('Red dragonhide',   'Red dragon leather',   20),
  tan('Black dragonhide', 'Black dragon leather', 20),

  // Spinning (wheel, ~3 ticks each)
  craft('Ball of wool', 1,  1,  2.5, [['Wool', 1]], 3, 'Spin ball of wool'),
  craft('Bow string',   1, 10, 15.0, [['Flax', 1]], 3, 'Spin bow string'),

  // Soft leather
  leather('Leather gloves',     1, 13.8),
  leather('Leather boots',      7, 16.2),
  leather('Leather cowl',       9, 18.5),
  leather('Leather vambraces', 11, 22.0),
  leather('Leather body',      14, 25.0),
  leather('Leather chaps',     18, 27.0),
  craft('Coif', 1, 38, 37.0, [['Leather', 1], ['Thread', 1]], 3, 'Sew coif'),
  craft('Hardleather body', 1, 28, 35.0, [['Hard leather', 1], ['Thread', 1]], 3, 'Sew hardleather body'),

  // Dragonhide
  dhide("Green d'hide vambraces", 'Green dragon leather', 1, 57,  62),
  dhide("Green d'hide chaps",     'Green dragon leather', 2, 60, 124),
  dhide("Green d'hide body",      'Green dragon leather', 3, 63, 186),
  dhide("Blue d'hide vambraces",  'Blue dragon leather',  1, 66,  70),
  dhide("Blue d'hide chaps",      'Blue dragon leather',  2, 68, 140),
  dhide("Blue d'hide body",       'Blue dragon leather',  3, 71, 210),
  dhide("Red d'hide vambraces",   'Red dragon leather',   1, 73,  78),
  dhide("Red d'hide chaps",       'Red dragon leather',   2, 75, 156),
  dhide("Red d'hide body",        'Red dragon leather',   3, 77, 234),
  dhide("Black d'hide vambraces", 'Black dragon leather', 1, 79,  86),
  dhide("Black d'hide chaps",     'Black dragon leather', 2, 82, 172),
  dhide("Black d'hide body",      'Black dragon leather', 3, 84, 258),

  // Glass
  craft('Molten glass', 1, 1, 20, [['Bucket of sand', 1], ['Soda ash', 1]], 3, 'Smelt molten glass'),
  glass('Beer glass',            1, 17.5),
  glass('Empty candle lantern',  4, 19.0),
  glass('Oil lamp',             12, 25.0),
  glass('Vial',                 33, 35.0),
  glass('Empty fishbowl',       42, 42.5),
  glass('Unpowered orb',  46, 52.5),
  glass('Lantern lens',   49, 55.0),
  glass('Light orb',      87, 70.0),

  // Gem cutting (opal/jade/red topaz can crush on failure)
  cut('Opal',         1,  15.0, [0.503906, 0.980469, 3.7]),
  cut('Jade',        13,  20.0, [0.464844, 0.960938, 5.0]),
  cut('Red topaz',   16,  25.0, [0.445313, 0.941406, 6.3]),
  cut('Sapphire',    20,  50.0),
  cut('Emerald',     27,  67.5),
  cut('Ruby',        34,  85.0),
  cut('Diamond',     43, 107.5),
  cut('Dragonstone', 55, 137.5),

  // Gold jewellery (furnace + moulds)
  jewellery('Gold ring',        5, 15),
  jewellery('Gold necklace',    6, 20),
  jewellery('Gold bracelet',    7, 25),
  jewellery('Gold amulet (u)',  8, 30),
  stringAmulet('Gold', 8),

  jewellery('Sapphire ring',       20, 40, 'Sapphire'),
  jewellery('Sapphire necklace',   22, 55, 'Sapphire'),
  jewellery('Sapphire bracelet',   23, 60, 'Sapphire'),
  jewellery('Sapphire amulet (u)', 24, 65, 'Sapphire'),
  stringAmulet('Sapphire', 24),

  jewellery('Emerald ring',       27, 55, 'Emerald'),
  jewellery('Emerald necklace',   29, 60, 'Emerald'),
  jewellery('Emerald bracelet',   30, 65, 'Emerald'),
  jewellery('Emerald amulet (u)', 31, 70, 'Emerald'),
  stringAmulet('Emerald', 31),

  jewellery('Ruby ring',       34, 70, 'Ruby'),
  jewellery('Ruby necklace',   40, 75, 'Ruby'),
  jewellery('Ruby bracelet',   42, 80, 'Ruby'),
  jewellery('Ruby amulet (u)', 50, 85, 'Ruby'),
  stringAmulet('Ruby', 50),

  jewellery('Diamond ring',       43,  85, 'Diamond'),
  jewellery('Diamond necklace',   56,  90, 'Diamond'),
  jewellery('Diamond bracelet',   58,  95, 'Diamond'),
  jewellery('Diamond amulet (u)', 70, 107.5, 'Diamond'),
  stringAmulet('Diamond', 70),

  jewellery('Dragonstone ring',  55, 100, 'Dragonstone'),
  jewellery('Dragon necklace',   72, 105, 'Dragonstone'),
  jewellery('Dragonstone bracelet', 74, 110, 'Dragonstone'),
  jewellery('Dragonstone amulet (u)', 80, 150, 'Dragonstone'),
  stringAmulet('Dragonstone', 80),

  // Silver
  craft('Tiara', 1, 23, 52.5, [['Silver bar', 1]], 3, 'Mould tiara'),

  // Battlestaves
  battlestaff('Water', 54, 100.0),
  battlestaff('Earth', 58, 112.5),
  battlestaff('Fire',  62, 125.0),
  battlestaff('Air',   66, 137.5),
];
