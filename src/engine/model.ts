// Core model for the multi-skill production optimizer.

export type Skill =
  // production
  | 'smithing' | 'cooking' | 'crafting' | 'fletching' | 'herblore'
  // gathering
  | 'mining' | 'fishing' | 'woodcutting';

export const PRODUCTION_SKILLS: Skill[] = ['smithing', 'cooking', 'crafting', 'fletching', 'herblore'];
export const GATHERING_SKILLS: Skill[] = ['mining', 'fishing', 'woodcutting'];
export const ALL_SKILLS: Skill[] = [...PRODUCTION_SKILLS, ...GATHERING_SKILLS];

export const SKILL_LABEL: Record<Skill, string> = {
  smithing:    'Smithing',
  cooking:     'Cooking',
  crafting:    'Crafting',
  fletching:   'Fletching',
  herblore:    'Herblore',
  mining:      'Mining',
  fishing:     'Fishing',
  woodcutting: 'Woodcutting',
};

export const SKILL_ICON: Record<Skill, string> = {
  smithing:    'Smithing_icon.png',
  cooking:     'Cooking_icon.png',
  crafting:    'Crafting_icon.png',
  fletching:   'Fletching_icon.png',
  herblore:    'Herblore_icon.png',
  mining:      'Mining_icon.png',
  fishing:     'Fishing_icon.png',
  woodcutting: 'Woodcutting_icon.png',
};

export const SKILL_COLOR: Record<Skill, string> = {
  smithing:    '#42a5f5',
  cooking:     '#ab47bc',
  crafting:    '#8d6e63',
  fletching:   '#26c6da',
  herblore:    '#9ccc65',
  mining:      '#ff8a65',
  fishing:     '#5c9ce6',
  woodcutting: '#66bb6a',
};

export interface ItemStack {
  item: string; // exact GE item name
  qty: number;
}

/**
 * Level-dependent failure chance for a cooking action. Burn chance falls
 * linearly from `atOne` at level 1 to 0 at the stop-burn level; a burnt
 * attempt takes the same ticks, consumes the inputs, and gives no xp.
 * `stop: 100` marks food that still burns at 99 (e.g. sharks on a range).
 */
export interface BurnInfo {
  stop: number;           // stop-burn level on a standard range
  stopGauntlets?: number; // with cooking gauntlets; defaults to stop
  atOne?: number;         // burn chance at level 1; default DEFAULT_BURN_AT_ONE
}

/**
 * Level-dependent failure chance for gem cutting (opal, jade, red topaz —
 * see https://oldschool.runescape.wiki/w/Crushed_gem). Success chance rises
 * linearly from `successAtMin` at the recipe's crafting level requirement to
 * `successAtNinetyNine` at level 99. A failed attempt still consumes the
 * uncut gem and a tick, but yields a crushed gem and a small amount of xp
 * instead of the cut gem and its usual xp.
 */
export interface CrushInfo {
  successAtMin: number;
  successAtNinetyNine: number;
  xp: number;         // xp gained on failure, in place of the recipe's normal xp
  output: ItemStack;  // crushed gem produced on failure, in place of the normal output
}

export interface Recipe {
  id: string;                              // unique, e.g. 'smith:Rune platebody'
  name: string;                            // action label, e.g. 'Smith rune platebody'
  skill?: Skill;                           // primary skill (grouping/color); omit for free actions with no xp (e.g. combat drops, filling water)
  inputs: ItemStack[];                     // [] for gathering recipes
  outputs: ItemStack[];                    // usually length 1
  xp: Partial<Record<Skill, number>>;      // xp per action
  levels: Partial<Record<Skill, number>>;  // level requirements per skill
  ticks: number;                           // game ticks per action (0.6s each)
  fee?: number;                            // flat gp cost per action (e.g. tanning fee)
  burn?: BurnInfo;                         // cooking burn chance; absent = never fails
  crush?: CrushInfo;                       // gem-cutting crush chance; absent = never fails
  quest?: string;                          // quest that must be completed to perform this action, e.g. 'Dwarf Cannon'
}

/** How to obtain some quantity of an item, per cycle of the root action. */
export type Acquisition =
  | { kind: 'buy';    item: string; qty: number }
  | { kind: 'gather'; recipe: Recipe; runs: number }
  | { kind: 'craft';  recipe: Recipe; runs: number; inputs: Acquisition[] };

export type ActionNode = Extract<Acquisition, { kind: 'craft' | 'gather' }>;

/** One full way of producing a target item; one root action = one cycle. */
export interface Strategy {
  targetItem: string;
  root: ActionNode;
  key: string; // canonical route string, unique per (item, route)
}

export type RouteLabel = 'Only buy' | 'Buy or gather' | 'Gather everything';

export const ALL_ROUTES: RouteLabel[] = ['Only buy', 'Buy or gather', 'Gather everything'];

export const ROUTE_COLOR: Record<RouteLabel, string> = {
  'Only buy':          '#42a5f5',
  'Buy or gather':    '#ff8a65',
  'Gather everything': '#66bb6a',
};

export interface EvaluatedStrategy extends Strategy {
  cycleTicks: number;
  cycleCost: number;                          // gp spent on buy leaves per cycle
  cycleRevenue: number;                       // gp from selling output per cycle
  profitPerHour: number;
  xpPerHour: Partial<Record<Skill, number>>;
  levelReqs: Partial<Record<Skill, number>>;  // max over the tree
  questReqs: string[];                        // distinct quests required anywhere in the tree
  sellPrice: number;                          // gp per output item (low price)
  volume: number;                             // sell-side trades of the output item in last 5 min
  routeLabel: RouteLabel;
  actionSuccess: number;                      // success chance of the root action (1 unless it can burn/crush)
}

/** Sum xp/hr over the selected skills (unselected skills count zero). */
export function selectedXp(s: EvaluatedStrategy, skills: ReadonlySet<Skill>): number {
  let total = 0;
  for (const [skill, xp] of Object.entries(s.xpPerHour) as [Skill, number][]) {
    if (skills.has(skill)) total += xp;
  }
  return total;
}
