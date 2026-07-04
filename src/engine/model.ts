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

export interface Recipe {
  id: string;                              // unique, e.g. 'smith:Rune platebody'
  name: string;                            // action label, e.g. 'Smith rune platebody'
  skill: Skill;                            // primary skill (grouping/color)
  inputs: ItemStack[];                     // [] for gathering recipes
  outputs: ItemStack[];                    // usually length 1
  xp: Partial<Record<Skill, number>>;      // xp per action
  levels: Partial<Record<Skill, number>>;  // level requirements per skill
  ticks: number;                           // game ticks per action (0.6s each)
  fee?: number;                            // flat gp cost per action (e.g. tanning fee)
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

export type RouteLabel = 'Buy inputs' | 'Mixed' | 'Gather everything' | 'Gather & sell';

export const ALL_ROUTES: RouteLabel[] = ['Buy inputs', 'Mixed', 'Gather everything', 'Gather & sell'];

export const ROUTE_COLOR: Record<RouteLabel, string> = {
  'Buy inputs':        '#42a5f5',
  'Mixed':             '#ff8a65',
  'Gather everything': '#66bb6a',
  'Gather & sell':     '#8d6e63',
};

export interface EvaluatedStrategy extends Strategy {
  cycleTicks: number;
  cycleCost: number;                          // gp spent on buy leaves per cycle
  cycleRevenue: number;                       // gp from selling output per cycle
  profitPerHour: number;
  xpPerHour: Partial<Record<Skill, number>>;
  levelReqs: Partial<Record<Skill, number>>;  // max over the tree
  sellPrice: number;                          // gp per output item (low price)
  volume: number;                             // sell-side trades in last 5 min
  routeLabel: RouteLabel;
}

/** Sum xp/hr over the selected skills (unselected skills count zero). */
export function selectedXp(s: EvaluatedStrategy, skills: ReadonlySet<Skill>): number {
  let total = 0;
  for (const [skill, xp] of Object.entries(s.xpPerHour) as [Skill, number][]) {
    if (skills.has(skill)) total += xp;
  }
  return total;
}
