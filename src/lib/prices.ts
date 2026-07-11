// GE price fetching — pure API layer for the OSRS wiki real-time prices API.
// API is CORS-open; browsers cannot set a custom User-Agent (forbidden header).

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
  /** Number of high-price (instant-buy) trades in the last 5 minutes. 0 if no 5m average available. */
  highVolume: number;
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
    data: Record<
      string,
      { avgHighPrice: number | null; avgLowPrice: number | null; lowPriceVolume: number; highPriceVolume: number }
    >;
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
      highVolume: avg?.highPriceVolume ?? 0,
    });
  }
  return result;
}
