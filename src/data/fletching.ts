// Fletching — bows, crossbows, arrows, bolts, darts, javelins.
// Smithed tips/limbs interlock with the smithing data (cross-skill chains).

import { Recipe } from './schema';

function fletch(
  output: string, outQty: number, level: number, xp: number,
  inputs: [string, number][], ticks: number, name?: string, quest?: string,
): Recipe {
  return {
    id: `fletch:${output}`,
    name: name ?? `Fletch ${output}`,
    skill: 'fletching',
    inputs: inputs.map(([item, qty]) => ({ item, qty })),
    outputs: [{ item: output, qty: outQty }],
    xp: { fletching: xp },
    levels: { fletching: level },
    ticks,
    quest,
  };
}

/** Cut an unstrung bow from a log (3 ticks), then string it (2 ticks). */
function bow(
  kind: string, log: string, cutLevel: number, cutXp: number,
): Recipe[] {
  const unstrung = `${kind} (u)`;
  return [
    fletch(unstrung, 1, cutLevel, cutXp, [[log, 1]], 3, `Cut ${unstrung}`),
    fletch(kind, 1, cutLevel, cutXp, [[unstrung, 1], ['Bow string', 1]], 2, `String ${kind}`),
  ];
}

/** Crossbow: cut stock, attach smithed limbs, string. Same level for all three actions. */
function crossbow(
  kind: string, log: string, stock: string, limbs: string,
  level: number, stockXp: number, attachXp: number,
  unstrungName?: string,
): Recipe[] {
  const unstrung = unstrungName ?? `${kind} crossbow (u)`;
  const strung = `${kind} crossbow`;
  return [
    fletch(stock, 1, level, stockXp, [[log, 1]], 3, `Cut ${stock.toLowerCase()}`),
    fletch(unstrung, 1, level, attachXp, [[stock, 1], [limbs, 1]], 2, `Attach ${limbs.toLowerCase()}`),
    fletch(strung, 1, level, attachXp / 2, [[unstrung, 1], ['Crossbow string', 1]], 2, `String ${strung.toLowerCase()}`),
  ];
}

/** Tip 15 headless arrows (2 ticks per batch). */
const arrows = (metal: string, tips: string, level: number, xpPer15: number) =>
  fletch(`${metal} arrow`, 15, level, xpPer15,
    [['Headless arrow', 15], [tips, 15]], 2, `Tip ${metal.toLowerCase()} arrows`);

/** Feather 10 dart tips (2 ticks per batch). */
const darts = (metal: string, level: number, xpPer10: number) =>
  fletch(`${metal} dart`, 10, level, xpPer10,
    [[`${metal} dart tip`, 10], ['Feather', 10]], 2, `Fletch ${metal.toLowerCase()} darts`);

/** Feather 10 unfinished bolts (2 ticks per batch). */
const bolts = (metal: string, unf: string, level: number, xpPer10: number) =>
  fletch(`${metal} bolts`, 10, level, xpPer10,
    [[unf, 10], ['Feather', 10]], 2, `Feather ${metal.toLowerCase()} bolts`);

/** Tip 15 javelin shafts (2 ticks per batch). */
const javelins = (metal: string, level: number, xpPer15: number) =>
  fletch(`${metal} javelin`, 15, level, xpPer15,
    [['Javelin shaft', 15], [`${metal} javelin tips`, 15]], 2, `Make ${metal.toLowerCase()} javelins`);

export const FLETCHING_RECIPES: Recipe[] = [
  // Shafts & headless arrows
  fletch('Arrow shaft', 15, 1, 5, [['Logs', 1]], 2, 'Cut arrow shafts'),
  fletch('Javelin shaft', 15, 3, 5, [['Logs', 1]], 2, 'Cut javelin shafts'),
  fletch('Headless arrow', 15, 1, 15, [['Arrow shaft', 15], ['Feather', 15]], 2, 'Attach feathers to shafts'),

  // Bows (cut xp == string xp per the wiki)
  ...bow('Shortbow',        'Logs',         5,   5.0),
  ...bow('Longbow',         'Logs',        10,  10.0),
  ...bow('Oak shortbow',    'Oak logs',    20,  16.5),
  ...bow('Oak longbow',     'Oak logs',    25,  25.0),
  ...bow('Willow shortbow', 'Willow logs', 35,  33.3),
  ...bow('Willow longbow',  'Willow logs', 40,  41.5),
  ...bow('Maple shortbow',  'Maple logs',  50,  50.0),
  ...bow('Maple longbow',   'Maple logs',  55,  58.3),
  ...bow('Yew shortbow',    'Yew logs',    65,  67.5),
  ...bow('Yew longbow',     'Yew logs',    70,  75.0),
  ...bow('Magic shortbow',  'Magic logs',  80,  83.3),
  ...bow('Magic longbow',   'Magic logs',  85,  91.5),

  // Crossbows (stock log pairing per tier; blurite skipped — untradeable)
  ...crossbow('Bronze',  'Logs',           'Wooden stock',   'Bronze limbs',      9,  6,  12),
  ...crossbow('Iron',    'Willow logs',    'Willow stock',   'Iron limbs',       39, 22.5, 44),
  ...crossbow('Steel',   'Teak logs',      'Teak stock',     'Steel limbs',      46, 27,  54),
  ...crossbow('Mithril', 'Maple logs',     'Maple stock',    'Mithril limbs',    54, 32,  64),
  ...crossbow('Adamant', 'Mahogany logs',  'Mahogany stock', 'Adamantite limbs', 61, 41,  82),
  ...crossbow('Rune',    'Yew logs',       'Yew stock',      'Runite limbs',     69, 50, 100, 'Runite crossbow (u)'),

  // Arrows (xp per 15)
  arrows('Bronze',   'Bronze arrowtips',    1,  19.5),
  arrows('Iron',     'Iron arrowtips',     15,  37.5),
  arrows('Steel',    'Steel arrowtips',    30,  75.0),
  arrows('Mithril',  'Mithril arrowtips',  45, 112.5),
  arrows('Adamant',  'Adamant arrowtips',  60, 150.0),
  arrows('Rune',     'Rune arrowtips',     75, 187.5),
  arrows('Amethyst', 'Amethyst arrowtips', 82, 202.5),

  // Darts (xp per 10)
  darts('Bronze',  10,  18),
  darts('Iron',    22,  38),
  darts('Steel',   37,  75),
  darts('Mithril', 52, 112),
  darts('Adamant', 67, 150),
  darts('Rune',    81, 188),
  darts('Dragon',  95, 250),

  // Bolts (xp per 10)
  bolts('Bronze',  'Bronze bolts (unf)',   9,   5),
  bolts('Iron',    'Iron bolts (unf)',    39,  15),
  bolts('Steel',   'Steel bolts (unf)',   46,  35),
  bolts('Mithril', 'Mithril bolts (unf)', 54,  50),
  bolts('Adamant', 'Adamant bolts(unf)',  61,  70),
  bolts('Runite',  'Runite bolts (unf)',  69, 100),

  // Javelins (xp per 15)
  javelins('Bronze',   3,  15),
  javelins('Iron',    17,  30),
  javelins('Steel',   32,  75),
  javelins('Mithril', 47, 120),
  javelins('Adamant', 62, 150),
  javelins('Rune',    77, 186),
];
