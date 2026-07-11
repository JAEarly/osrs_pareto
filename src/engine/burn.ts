// Cooking burn model — two-anchor linear: burn chance falls from `atOne`
// at level 1 to 0 at the food's stop-burn level (see BurnInfo in model.ts).

import { Recipe } from './model';

/** Everything level-dependent that evaluation needs. */
export interface EvalContext {
  cookingLevel: number;
  gauntlets: boolean;
}

/** Default burn chance at cooking level 1. Must stay below 1 so expected
 *  attempts (1/success) is always finite. */
export const DEFAULT_BURN_AT_ONE = 0.6;

/**
 * Expected success chance of one attempt of `recipe`; 1 for non-burnable
 * recipes. Level is clamped to at least the recipe's cooking requirement,
 * so locked strategies show the numbers you'd get on first unlocking them.
 */
export function cookSuccess(recipe: Recipe, ctx: EvalContext): number {
  const burn = recipe.burn;
  if (!burn) return 1;
  const stop = ctx.gauntlets ? burn.stopGauntlets ?? burn.stop : burn.stop;
  const level = Math.max(ctx.cookingLevel, recipe.levels.cooking ?? 1);
  const atOne = burn.atOne ?? DEFAULT_BURN_AT_ONE;
  const burnChance = Math.min(1, Math.max(0, (atOne * (stop - level)) / (stop - 1)));
  return 1 - burnChance;
}
