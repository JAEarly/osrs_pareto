// Shared shape for hand-curated recipe data files.
//
// Global assumptions baked into the data (also surfaced in the site FAQ):
// - 0% cooking burn (high-level / gauntlets equivalent).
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
