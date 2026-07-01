// GE price fetching — ported from prices.py
// API is CORS-open; browsers cannot set a custom User-Agent (forbidden header).

export type BarSource = 'buy' | 'smelt' | 'mine';

export const SOURCE_COLOR: Record<BarSource, string> = {
  buy:   '#42a5f5',
  smelt: '#ff8a65',
  mine:  '#66bb6a',
};
export const SOURCE_LABEL: Record<BarSource, string> = {
  buy:   'Buy bars',
  smelt: 'Smelt bars',
  mine:  'Mine + smelt',
};

const BASE = 'https://prices.runescape.wiki/api/v1/osrs';

export async function fetchMapping(): Promise<Map<string, number>> {
  const res = await fetch(`${BASE}/mapping`);
  if (!res.ok) throw new Error(`Mapping fetch failed: ${res.status}`);
  const data = (await res.json()) as { name: string; id: number; icon?: string }[];
  return new Map(data.map(e => [e.name, e.id]));
}

export async function fetchMappingWithIcons(): Promise<{
  nameToId: Map<string, number>;
  nameToIcon: Map<string, string>;
}> {
  const res = await fetch(`${BASE}/mapping`);
  if (!res.ok) throw new Error(`Mapping fetch failed: ${res.status}`);
  const data = (await res.json()) as { name: string; id: number; icon?: string }[];
  const nameToId = new Map(data.map(e => [e.name, e.id]));
  const nameToIcon = new Map(data.filter(e => e.icon).map(e => [e.name, e.icon!]));
  return { nameToId, nameToIcon };
}

export function iconUrl(icon: string): string {
  return `https://oldschool.runescape.wiki/images/${icon.replace(/ /g, '_')}`;
}

export function itemWikiUrl(id: number): string {
  return `https://prices.runescape.wiki/osrs/item/${id}`;
}

export interface PriceInfo {
  high: number;
  low: number;
  /** Number of low-price (instant-sell) trades in the last 5 minutes. 0 if no 5m average available. */
  lowVolume: number;
}

/**
 * Volume-weighted average price over the last 5 minutes, falling back to the
 * single most recent trade (/latest) for items with no trades in that window.
 */
export async function fetchLatest(): Promise<Map<number, PriceInfo>> {
  const [avgRes, latestRes] = await Promise.all([fetch(`${BASE}/5m`), fetch(`${BASE}/latest`)]);
  if (!avgRes.ok) throw new Error(`5m average fetch failed: ${avgRes.status}`);
  if (!latestRes.ok) throw new Error(`Latest fetch failed: ${latestRes.status}`);

  const avgData = (await avgRes.json()) as {
    data: Record<string, { avgHighPrice: number | null; avgLowPrice: number | null; lowPriceVolume: number }>;
  };
  const latestData = (await latestRes.json()) as {
    data: Record<string, { high: number; low: number }>;
  };

  const result = new Map<number, PriceInfo>();
  for (const [k, v] of Object.entries(latestData.data)) {
    const id = Number(k);
    const avg = avgData.data[k];
    result.set(id, {
      high: avg?.avgHighPrice ?? v.high,
      low: avg?.avgLowPrice ?? v.low,
      lowVolume: avg?.lowPriceVolume ?? 0,
    });
  }
  return result;
}

// --- Tick rates ---------------------------------------------------------------
export const SMELT_TICKS_PER_BAR = 5;   // regular furnace
export const SMITH_TICKS_PER_ITEM = 5;  // anvil

// XP gained per bar smelted. Iron assumes ring of forging (100% success).
export const SMELT_XP_PER_BAR: Record<string, number> = {
  'Bronze bar':     6.2,
  'Iron bar':       12.5,
  'Steel bar':      17.5,
  'Mithril bar':    30.0,
  'Adamantite bar': 37.5,
  'Runite bar':     50.0,
};

// Ticks to mine one unit of each ore (rune pickaxe, good spot).
export const MINE_TICKS_PER_ORE: Record<string, number> = {
  'Copper ore':     3,
  'Tin ore':        3,
  'Iron ore':       3,
  'Coal':           4,
  'Mithril ore':    6,
  'Adamantite ore': 6,
  'Runite ore':    50,
};

// Ores required to smelt one bar.
export const ORE_REQUIREMENTS: Record<string, [string, number][]> = {
  'Bronze bar':     [['Copper ore', 1], ['Tin ore', 1]],
  'Iron bar':       [['Iron ore', 1]],
  'Steel bar':      [['Iron ore', 1], ['Coal', 2]],
  'Mithril bar':    [['Mithril ore', 1], ['Coal', 4]],
  'Adamantite bar': [['Adamantite ore', 1], ['Coal', 6]],
  'Runite bar':     [['Runite ore', 1], ['Coal', 8]],
};

/** Cost to acquire one bar (gp). Returns null if price data is missing. */
export function barCost(
  barName: string,
  source: BarSource,
  nameToId: Map<string, number>,
  latest: Map<number, PriceInfo>,
): number | null {
  if (source === 'buy') {
    const id = nameToId.get(barName);
    if (id == null) return null;
    return latest.get(id)?.high ?? null;
  }
  if (source === 'mine') return 0;

  // smelt: sum ore buy prices
  const ores = ORE_REQUIREMENTS[barName];
  if (!ores) return null;
  let total = 0;
  for (const [ore, qty] of ores) {
    const id = nameToId.get(ore);
    if (id == null) return null;
    const price = latest.get(id)?.high;
    if (price == null) return null;
    total += price * qty;
  }
  return total;
}
