// Smithing recipes — ported from recipes.py
// All anvil products (spear/hasta excluded: require logs + barbarian smith).

export interface Recipe {
  name: string;       // exact GE item name
  barName: string;    // exact GE bar name
  barCount: number;
  levelReq: number;
  outputQty: number;
  xpOverride?: number; // total XP per action (when item deviates from tier formula)
}

export const TIER_XP_PER_BAR: Record<string, number> = {
  'Bronze bar':     12.5,
  'Iron bar':       25.0,
  'Steel bar':      37.5,
  'Mithril bar':    50.0,
  'Adamantite bar': 62.5,
  'Runite bar':     75.0,
};

export function recipeXp(r: Recipe): number {
  if (r.xpOverride !== undefined) return r.xpOverride;
  return r.barCount * (TIER_XP_PER_BAR[r.barName] ?? 0);
}

function r(
  name: string, barName: string, barCount: number, levelReq: number,
  outputQty = 1, xpOverride?: number,
): Recipe {
  return { name, barName, barCount, levelReq, outputQty, xpOverride };
}

const B = 'Bronze bar';
const I = 'Iron bar';
const S = 'Steel bar';
const M = 'Mithril bar';
const A = 'Adamantite bar';
const R = 'Runite bar';

export const RECIPES: Recipe[] = [
  // Bronze (12.5 xp/bar)
  r('Bronze dagger',         B, 1,  1),
  r('Bronze axe',            B, 1,  1),
  r('Bronze mace',           B, 1,  2),
  r('Bronze med helm',       B, 1,  3),
  r('Bronze bolts (unf)',    B, 1,  3, 10),
  r('Bronze sword',          B, 1,  4),
  r('Bronze dart tip',       B, 1,  4, 10),
  r('Bronze nails',          B, 1,  4, 15),
  r('Bronze scimitar',       B, 2,  5),
  r('Bronze arrowtips',      B, 1,  5, 15),
  r('Bronze limbs',          B, 1,  6),
  r('Bronze longsword',      B, 2,  6),
  r('Bronze javelin tips',   B, 1,  6,  5),
  r('Bronze full helm',      B, 2,  7),
  r('Bronze knife',          B, 1,  7,  5),
  r('Bronze sq shield',      B, 2,  8),
  r('Bronze warhammer',      B, 3,  9),
  r('Bronze battleaxe',      B, 3, 10),
  r('Bronze chainbody',      B, 3, 11),
  r('Bronze kiteshield',     B, 3, 12),
  r('Bronze claws',          B, 2, 13),
  r('Bronze 2h sword',       B, 3, 14),
  r('Bronze platelegs',      B, 3, 16),
  r('Bronze plateskirt',     B, 3, 16),
  r('Bronze platebody',      B, 5, 18),

  // Iron (25 xp/bar)
  r('Iron dagger',           I, 1, 15),
  r('Iron axe',              I, 1, 16),
  r('Iron mace',             I, 1, 17),
  r('Iron spit',             I, 1, 17),
  r('Iron med helm',         I, 1, 18),
  r('Iron bolts (unf)',      I, 1, 18, 10),
  r('Iron sword',            I, 1, 19),
  r('Iron dart tip',         I, 1, 19, 10),
  r('Iron nails',            I, 1, 19, 15),
  r('Iron scimitar',         I, 2, 20),
  r('Iron arrowtips',        I, 1, 20, 15),
  r('Iron longsword',        I, 2, 21),
  r('Iron javelin tips',     I, 1, 21,  5),
  r('Iron full helm',        I, 2, 22),
  r('Iron knife',            I, 1, 22,  5),
  r('Iron sq shield',        I, 2, 23),
  r('Iron limbs',            I, 1, 23),
  r('Iron warhammer',        I, 3, 24),
  r('Iron battleaxe',        I, 3, 25),
  r('Iron chainbody',        I, 3, 26),
  r('Oil lantern frame',     I, 1, 26),
  r('Iron kiteshield',       I, 3, 27),
  r('Iron claws',            I, 2, 28),
  r('Iron 2h sword',         I, 3, 29),
  r('Iron platelegs',        I, 3, 31),
  r('Iron plateskirt',       I, 3, 31),
  r('Iron platebody',        I, 5, 33),

  // Steel (37.5 xp/bar)
  r('Steel dagger',          S, 1, 30),
  r('Steel axe',             S, 1, 31),
  r('Steel mace',            S, 1, 32),
  r('Steel med helm',        S, 1, 33),
  r('Steel bolts (unf)',     S, 1, 33, 10),
  r('Steel sword',           S, 1, 34),
  r('Steel nails',           S, 1, 34, 15),
  r('Steel dart tip',        S, 1, 34, 10),
  r('Steel scimitar',        S, 2, 35),
  r('Steel arrowtips',       S, 1, 35, 15),
  r('Steel cannonball',      S, 1, 35,  4, 25.6), // xp override: 25.6 total per action
  r('Steel limbs',           S, 1, 36),
  r('Steel longsword',       S, 2, 36),
  r('Steel javelin tips',    S, 1, 36,  5),
  r('Steel studs',           S, 1, 36),
  r('Steel full helm',       S, 2, 37),
  r('Steel knife',           S, 1, 37,  5),
  r('Steel sq shield',       S, 2, 38),
  r('Steel warhammer',       S, 3, 39),
  r('Steel battleaxe',       S, 3, 40),
  r('Steel chainbody',       S, 3, 41),
  r('Steel kiteshield',      S, 3, 42),
  r('Steel claws',           S, 2, 43),
  r('Steel 2h sword',        S, 3, 44),
  r('Steel platelegs',       S, 3, 46),
  r('Steel plateskirt',      S, 3, 46),
  r('Steel platebody',       S, 5, 48),
  r('Bullseye lantern (unf)',S, 1, 49),

  // Mithril (50 xp/bar)
  r('Mithril dagger',        M, 1, 50),
  r('Mithril axe',           M, 1, 51),
  r('Mithril mace',          M, 1, 52),
  r('Mithril med helm',      M, 1, 53),
  r('Mithril bolts (unf)',   M, 1, 53, 10),
  r('Mithril sword',         M, 1, 54),
  r('Mithril nails',         M, 1, 54, 15),
  r('Mithril dart tip',      M, 1, 54, 10),
  r('Mithril scimitar',      M, 2, 55),
  r('Mithril arrowtips',     M, 1, 55, 15),
  r('Mithril limbs',         M, 1, 56),
  r('Mithril longsword',     M, 2, 56),
  r('Mithril javelin tips',  M, 1, 56,  5),
  r('Mithril full helm',     M, 2, 57),
  r('Mithril knife',         M, 1, 57,  5),
  r('Mithril sq shield',     M, 2, 58),
  r('Mithril warhammer',     M, 3, 59),
  r('Mith grapple tip',      M, 1, 59),
  r('Mithril battleaxe',     M, 3, 60),
  r('Mithril chainbody',     M, 3, 61),
  r('Mithril kiteshield',    M, 3, 62),
  r('Mithril claws',         M, 2, 63),
  r('Mithril 2h sword',      M, 3, 64),
  r('Mithril platelegs',     M, 3, 66),
  r('Mithril plateskirt',    M, 3, 66),
  r('Mithril platebody',     M, 5, 68),

  // Adamantite (62.5 xp/bar) — items use "Adamant" prefix; bar + nails + limbs use "Adamantite"
  r('Adamant dagger',        A, 1, 70),
  r('Adamant axe',           A, 1, 71),
  r('Adamant mace',          A, 1, 72),
  r('Adamant med helm',      A, 1, 73),
  r('Adamant bolts(unf)',    A, 1, 73, 10), // no space before (unf) — GE name
  r('Adamant sword',         A, 1, 74),
  r('Adamantite nails',      A, 1, 74, 15),
  r('Adamant dart tip',      A, 1, 74, 10),
  r('Adamant scimitar',      A, 2, 75),
  r('Adamant arrowtips',     A, 1, 75, 15),
  r('Adamantite limbs',      A, 1, 76),
  r('Adamant longsword',     A, 2, 76),
  r('Adamant javelin tips',  A, 1, 76,  5),
  r('Adamant full helm',     A, 2, 77),
  r('Adamant knife',         A, 1, 77,  5),
  r('Adamant sq shield',     A, 2, 78),
  r('Adamant warhammer',     A, 3, 79),
  r('Adamant battleaxe',     A, 3, 80),
  r('Adamant chainbody',     A, 3, 81),
  r('Adamant kiteshield',    A, 3, 82),
  r('Adamant claws',         A, 2, 83),
  r('Adamant 2h sword',      A, 3, 84),
  r('Adamant platelegs',     A, 3, 86),
  r('Adamant plateskirt',    A, 3, 86),
  r('Adamant platebody',     A, 5, 88),

  // Runite (75 xp/bar) — items use "Rune"; bolts use "Runite"; no Rune limbs
  r('Rune dagger',           R, 1, 85),
  r('Rune axe',              R, 1, 86),
  r('Rune mace',             R, 1, 87),
  r('Rune med helm',         R, 1, 88),
  r('Runite bolts (unf)',    R, 1, 88, 10),
  r('Rune sword',            R, 1, 89),
  r('Rune nails',            R, 1, 89, 15),
  r('Rune dart tip',         R, 1, 89, 10),
  r('Rune scimitar',         R, 2, 90),
  r('Rune arrowtips',        R, 1, 90, 15),
  r('Rune longsword',        R, 2, 91),
  r('Rune javelin tips',     R, 1, 91,  5),
  r('Rune full helm',        R, 2, 92),
  r('Rune knife',            R, 1, 92,  5),
  r('Rune sq shield',        R, 2, 93),
  r('Rune warhammer',        R, 3, 94),
  r('Rune battleaxe',        R, 3, 95),
  r('Rune chainbody',        R, 3, 96),
  r('Rune kiteshield',       R, 3, 97),
  r('Rune claws',            R, 2, 98),
  r('Rune 2h sword',         R, 3, 99),
  r('Rune platelegs',        R, 3, 99),
  r('Rune plateskirt',       R, 3, 99),
  r('Rune platebody',        R, 5, 99),
];

export function craftableAtLevel(level: number): Recipe[] {
  return RECIPES.filter(recipe => recipe.levelReq <= level);
}
