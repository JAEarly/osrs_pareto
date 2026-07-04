// Player level lookup via the Wise Old Man API — the official Jagex hiscores
// endpoint has no CORS headers, so it can't be fetched from a static site.
// WOM mirrors the hiscores and serves `access-control-allow-origin: *`.

import { ALL_SKILLS, Skill } from '../engine/model';

const BASE = 'https://api.wiseoldman.net/v2/players';

interface WomSnapshot {
  latestSnapshot?: {
    data?: {
      skills?: Partial<Record<string, { level: number }>>;
    };
  };
}

/**
 * Fetch a player's levels. If WOM doesn't track the player yet, POST asks it
 * to import them from the official hiscores first.
 */
export async function fetchPlayerLevels(username: string): Promise<Partial<Record<Skill, number>>> {
  const name = encodeURIComponent(username.trim());
  if (!name) throw new Error('Enter a username');

  let res = await fetch(`${BASE}/${name}`);
  if (res.status === 404) {
    res = await fetch(`${BASE}/${name}`, { method: 'POST' });
  }
  if (!res.ok) {
    if (res.status === 400 || res.status === 404) {
      throw new Error(`"${username.trim()}" not found on the hiscores`);
    }
    if (res.status === 429) throw new Error('Rate limited — try again in a minute');
    throw new Error(`Lookup failed (${res.status})`);
  }

  const data = (await res.json()) as WomSnapshot;
  const skills = data.latestSnapshot?.data?.skills;
  if (!skills) throw new Error('No level data available for this player yet');

  const levels: Partial<Record<Skill, number>> = {};
  for (const skill of ALL_SKILLS) {
    const level = skills[skill]?.level;
    if (typeof level === 'number') {
      levels[skill] = Math.min(99, Math.max(1, Math.floor(level)));
    }
  }
  if (Object.keys(levels).length === 0) throw new Error('No level data available for this player yet');
  return levels;
}
