// Shared shape for hand-curated recipe data files.
//
// Global assumptions baked into the data (also surfaced in the site FAQ):
// - Cooking burn: linear from BurnInfo.atOne (default 60%) at level 1 to 0%
//   at the stop-burn level (stopGauntlets when the toggle is on); stop 100
//   means the food still burns at 99. Burnt attempts give no xp or output.
// - Gem crushing (opal/jade/red topaz only): success chance linear from
//   CrushInfo.successAtMin at the recipe's level to successAtNinetyNine at
//   99. A failed cut still consumes the uncut gem and a tick, but yields a
//   crushed gem and a small amount of xp instead. Crushed gems are treated
//   as untradeable (no GE price) per the wiki, so they add no revenue.
// - Iron smelting with ring of forging (100% success).
// - Untradeable tools (moulds, needles, chisels, knives) cost nothing.
// - GE 2% sale tax applied to revenue; NPC fees (tanning) via Recipe.fee.
// - Banking and travel time ignored.
// - Gathering ticks are optimistic per-resource averages at a good spot.

import { Recipe } from '../engine/model';

export type { Recipe, ItemStack, Skill } from '../engine/model';

/** Identity builder — exists so data files get inline type checking + a grep-able marker. */
export function rec(recipe: Recipe): Recipe {
  return recipe;
}
