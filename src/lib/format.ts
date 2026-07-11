/** Format a number with K / M suffix. */
export function fmt(v: number): string {
  const av = Math.abs(v);
  if (av >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (av >= 1_000)     return `${(v / 1_000).toFixed(1)}K`;
  return v.toFixed(0);
}

/**
 * Maps strategy key -> recipe number (1-based) within its target item,
 * numbered in a stable, sort-independent order. Callers must pass the same
 * (unfiltered) strategy list everywhere so numbers agree across the app.
 */
export function recipeNumbers<T extends { key: string; targetItem: string }>(
  rows: T[],
): Map<string, number> {
  const byItem = new Map<string, T[]>();
  for (const r of rows) {
    const list = byItem.get(r.targetItem) ?? [];
    list.push(r);
    byItem.set(r.targetItem, list);
  }
  const numbers = new Map<string, number>();
  for (const list of byItem.values()) {
    const ordered = [...list].sort((a, b) => a.key.localeCompare(b.key));
    ordered.forEach((r, i) => numbers.set(r.key, i + 1));
  }
  return numbers;
}

/**
 * Maps strategy key -> disambiguated item name for strategies that share a
 * target item (e.g. two routes to "Bronze arrow" get "Bronze arrow (1)" /
 * "Bronze arrow (2)"). Pass the same (unfiltered) list as recipeNumbers so
 * the numbers match what's shown on the item detail page.
 */
export function disambiguateItemNames<T extends { key: string; targetItem: string }>(
  rows: T[],
): Map<string, string> {
  const numbers = recipeNumbers(rows);
  const byItem = new Map<string, T[]>();
  for (const r of rows) {
    const list = byItem.get(r.targetItem) ?? [];
    list.push(r);
    byItem.set(r.targetItem, list);
  }
  const displayName = new Map<string, string>();
  for (const [item, list] of byItem) {
    if (list.length <= 1) continue;
    for (const r of list) displayName.set(r.key, `${item} (${numbers.get(r.key)})`);
  }
  return displayName;
}
