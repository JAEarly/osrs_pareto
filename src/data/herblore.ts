// Herblore — herb cleaning, unfinished potions, and 3-dose potions.
// Unfinished potions give no xp; the xp lands on the finishing action.

import { Recipe } from './schema';

function clean(herb: string, level: number, xp: number, grimyName?: string): Recipe {
  return {
    id: `herb:${herb}`,
    name: `Clean grimy ${herb.toLowerCase()}`,
    skill: 'herblore',
    inputs: [{ item: grimyName ?? `Grimy ${herb.toLowerCase()}`, qty: 1 }],
    outputs: [{ item: herb, qty: 1 }],
    xp: { herblore: xp },
    levels: { herblore: level },
    ticks: 2,
  };
}

function unf(herb: string, level: number, outputName?: string): Recipe {
  const output = outputName ?? `${herb.split(' ')[0]} potion (unf)`;
  return {
    id: `herb:${output}`,
    name: `Make ${output.toLowerCase()}`,
    skill: 'herblore',
    inputs: [{ item: herb, qty: 1 }, { item: 'Vial of water', qty: 1 }],
    outputs: [{ item: output, qty: 1 }],
    xp: {},
    levels: { herblore: level },
    ticks: 2,
  };
}

function potion(
  output: string, level: number, xp: number, unfPotion: string, secondary: string,
): Recipe {
  return {
    id: `herb:${output}`,
    name: `Mix ${output.replace('(3)', '')}`,
    skill: 'herblore',
    inputs: [{ item: unfPotion, qty: 1 }, { item: secondary, qty: 1 }],
    outputs: [{ item: output, qty: 1 }],
    xp: { herblore: xp },
    levels: { herblore: level },
    ticks: 2,
  };
}

export const HERBLORE_RECIPES: Recipe[] = [
  // Cleaning
  clean('Guam leaf',    3,  2.5),
  clean('Marrentill',   5,  3.8),
  clean('Tarromin',    11,  5.0),
  clean('Harralander', 20,  6.3),
  clean('Ranarr weed', 25,  7.5),
  clean('Toadflax',    30,  8.0),
  clean('Irit leaf',   40,  8.8),
  clean('Avantoe',     48, 10.0),
  clean('Kwuarm',      54, 11.3),
  clean('Snapdragon',  59, 11.8),
  clean('Cadantine',   65, 12.5),
  clean('Lantadyme',   67, 13.1),
  clean('Dwarf weed',  70, 13.8),
  clean('Torstol',     75, 15.0),

  // Unfinished potions (no xp; level = lowest potion using them)
  unf('Guam leaf',     3),
  unf('Marrentill',    5),
  unf('Tarromin',     12),
  unf('Harralander',  22),
  unf('Ranarr weed',  30),
  unf('Toadflax',     34),
  unf('Irit leaf',    45),
  unf('Avantoe',      50),
  unf('Kwuarm',       55),
  unf('Snapdragon',   63),
  unf('Cadantine',    66),
  unf('Lantadyme',    69),
  unf('Dwarf weed',   72, 'Dwarf weed potion (unf)'),
  unf('Torstol',      78),

  // Potions (3-dose)
  potion('Attack potion(3)',      3,  25.0, 'Guam potion (unf)',        'Eye of newt'),
  potion('Antipoison(3)',         5,  37.5, 'Marrentill potion (unf)',  'Unicorn horn dust'),
  potion('Strength potion(3)',   12,  50.0, 'Tarromin potion (unf)',    'Limpwurt root'),
  potion('Restore potion(3)',    22,  62.5, 'Harralander potion (unf)', "Red spiders' eggs"),
  potion('Energy potion(3)',     26,  67.5, 'Harralander potion (unf)', 'Chocolate dust'),
  potion('Defence potion(3)',    30,  75.0, 'Ranarr potion (unf)',      'White berries'),
  potion('Agility potion(3)',    34,  80.0, 'Toadflax potion (unf)',    "Toad's legs"),
  potion('Combat potion(3)',     36,  84.0, 'Harralander potion (unf)', 'Goat horn dust'),
  potion('Prayer potion(3)',     38,  87.5, 'Ranarr potion (unf)',      'Snape grass'),
  potion('Super attack(3)',      45, 100.0, 'Irit potion (unf)',        'Eye of newt'),
  potion('Superantipoison(3)',   48, 106.3, 'Irit potion (unf)',        'Unicorn horn dust'),
  potion('Super energy(3)',      52, 117.5, 'Avantoe potion (unf)',     'Mort myre fungus'),
  potion('Super strength(3)',    55, 125.0, 'Kwuarm potion (unf)',      'Limpwurt root'),
  potion('Super restore(3)',     63, 142.5, 'Snapdragon potion (unf)',  "Red spiders' eggs"),
  potion('Super defence(3)',     66, 150.0, 'Cadantine potion (unf)',   'White berries'),
  potion('Antifire potion(3)',   69, 157.5, 'Lantadyme potion (unf)',   'Dragon scale dust'),
  potion('Ranging potion(3)',    72, 162.5, 'Dwarf weed potion (unf)',  'Wine of zamorak'),
  potion('Magic potion(3)',      76, 172.5, 'Lantadyme potion (unf)',   'Potato cactus'),
  potion('Zamorak brew(3)',      78, 175.0, 'Torstol potion (unf)',     'Jug of wine'),
  potion('Saradomin brew(3)',    81, 180.0, 'Toadflax potion (unf)',    'Crushed nest'),

  // Stamina: super energy + amylase
  {
    id: 'herb:Stamina potion(3)',
    name: 'Mix stamina potion',
    skill: 'herblore',
    inputs: [{ item: 'Super energy(3)', qty: 1 }, { item: 'Amylase crystal', qty: 3 }],
    outputs: [{ item: 'Stamina potion(3)', qty: 1 }],
    xp: { herblore: 76.5 },
    levels: { herblore: 77 },
    ticks: 2,
  },
];
