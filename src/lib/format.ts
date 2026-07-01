/** Format a number with K / M suffix. */
export function fmt(v: number): string {
  const av = Math.abs(v);
  if (av >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (av >= 1_000)     return `${(v / 1_000).toFixed(1)}K`;
  return v.toFixed(0);
}
