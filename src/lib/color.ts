// red -> green, matching --red / --green tokens in styles.css
const RED:   [number, number, number] = [0xef, 0x53, 0x50];
const GREEN: [number, number, number] = [0x66, 0xbb, 0x6a];

/** t in [0,1], 0 = worst (red), 1 = best (green). */
export function heatColor(t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const r = Math.round(RED[0] + (GREEN[0] - RED[0]) * clamped);
  const g = Math.round(RED[1] + (GREEN[1] - RED[1]) * clamped);
  const b = Math.round(RED[2] + (GREEN[2] - RED[2]) * clamped);
  return `rgb(${r}, ${g}, ${b})`;
}

/** Like heatColor, but any negative value clamps to a red shade regardless of normalized position. */
export function gpHeatColor(profit: number, gpNorm: number): string {
  if (profit < 0) return heatColor(0);
  return heatColor(gpNorm);
}
