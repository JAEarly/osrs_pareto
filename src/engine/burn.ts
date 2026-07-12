// Failure-chance models — cooking burns (see BurnInfo) and gem-cutting
// crushes (see CrushInfo), both in model.ts. Two-anchor linear in each case.

import { Recipe } from './model';

/** Everything level-dependent that evaluation needs. */
export interface EvalContext {
  cookingLevel: number;
  craftingLevel: number;
  gauntlets: boolean;
}

/** Default burn chance at cooking level 1. Must stay below 1 so expected
 *  attempts (1/success) is always finite. */
export const DEFAULT_BURN_AT_ONE = 0.6;

/**
 * Expected success chance of one attempt of `recipe`; 1 for recipes that
 * never fail. Level is clamped to at least the recipe's requirement, so
 * locked strategies show the numbers you'd get on first unlocking them.
 */
export function actionSuccess(recipe: Recipe, ctx: EvalContext): number {
  const burn = recipe.burn;
  if (burn) {
    const stop = ctx.gauntlets ? burn.stopGauntlets ?? burn.stop : burn.stop;
    const level = Math.max(ctx.cookingLevel, recipe.levels.cooking ?? 1);
    const atOne = burn.atOne ?? DEFAULT_BURN_AT_ONE;
    const burnChance = Math.min(1, Math.max(0, (atOne * (stop - level)) / (stop - 1)));
    return 1 - burnChance;
  }
  const crush = recipe.crush;
  if (crush) {
    const minLevel = recipe.levels.crafting ?? 1;
    const level = Math.max(ctx.craftingLevel, minLevel);
    if (level >= 99) return crush.successAtNinetyNine;
    const t = (level - minLevel) / (99 - minLevel);
    return crush.successAtMin + t * (crush.successAtNinetyNine - crush.successAtMin);
  }
  return 1;
}
