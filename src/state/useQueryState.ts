// Query state (target skills, objective, filters) mirrored into the hash
// route's search params so views are shareable.

import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ALL_ROUTES,
  ALL_SKILLS,
  RouteLabel,
  Skill,
} from '../engine/model';

export type Objective = 'xp' | 'balanced' | 'gp';

export const OBJECTIVE_LABEL: Record<Objective, string> = {
  xp: 'Best XP',
  balanced: 'Balanced',
  gp: 'Best GP',
};

const ROUTE_SLUG: Record<RouteLabel, string> = {
  'Buy inputs':        'buy',
  'Mixed':             'mixed',
  'Gather everything': 'gather',
  'Gather & sell':     'gathersell',
};
const SLUG_ROUTE = Object.fromEntries(
  Object.entries(ROUTE_SLUG).map(([route, slug]) => [slug, route as RouteLabel]),
);

// Strategies must train *every* selected skill, so the default is a single
// skill rather than all of them (no chain trains all five at once).
const DEFAULT_SKILLS: Skill[] = ['smithing'];

// Parse helpers work on a URLSearchParams snapshot so toggles can read the
// *current* value inside setParams (avoids stale-closure races on fast clicks).
function parseSkills(params: URLSearchParams): Set<Skill> {
  const raw = params.get('skills');
  if (!raw) return new Set<Skill>(DEFAULT_SKILLS);
  const parsed = raw.split(',').filter((s): s is Skill => (ALL_SKILLS as string[]).includes(s));
  return new Set<Skill>(parsed.length > 0 ? parsed : DEFAULT_SKILLS);
}

function parseRoutes(params: URLSearchParams): Set<RouteLabel> {
  const raw = params.get('routes');
  if (!raw) return new Set<RouteLabel>(ALL_ROUTES);
  const parsed = raw.split(',').map(s => SLUG_ROUTE[s]).filter((r): r is RouteLabel => r != null);
  return new Set<RouteLabel>(parsed.length > 0 ? parsed : ALL_ROUTES);
}

export interface QueryState {
  selectedSkills: Set<Skill>;
  objective: Objective;
  enabledRoutes: Set<RouteLabel>;
  showNonPareto: boolean;
  showLowVolume: boolean;
  toggleSkill: (s: Skill) => void;
  setObjective: (o: Objective) => void;
  toggleRoute: (r: RouteLabel) => void;
  toggleNonPareto: () => void;
  toggleLowVolume: () => void;
}

export function useQueryState(): QueryState {
  const [params, setParams] = useSearchParams();

  const selectedSkills = useMemo(() => parseSkills(params), [params]);
  const enabledRoutes = useMemo(() => parseRoutes(params), [params]);

  const objective = useMemo<Objective>(() => {
    const raw = params.get('obj');
    return raw === 'xp' || raw === 'gp' || raw === 'balanced' ? raw : 'balanced';
  }, [params]);

  const showNonPareto = params.get('all') === '1';
  const showLowVolume = params.get('lowvol') === '1';

  const update = useCallback(
    (mutate: (p: URLSearchParams) => void) => {
      // Read the committed URL rather than router state: rapid successive
      // toggles land before the router re-renders, and composing on stale
      // params would drop the earlier toggles. history.replaceState is
      // synchronous, so the hash always holds the latest value.
      const search = window.location.hash.split('?')[1] ?? '';
      const next = new URLSearchParams(search);
      mutate(next);
      setParams(next, { replace: true });
    },
    [setParams],
  );

  const toggleSkill = useCallback((skill: Skill) => {
    update(p => {
      const current = parseSkills(p);
      if (current.has(skill)) current.delete(skill);
      else current.add(skill);
      if (current.size === 0) return; // keep at least one skill selected
      const isDefault =
        current.size === DEFAULT_SKILLS.length && DEFAULT_SKILLS.every(s => current.has(s));
      if (isDefault) p.delete('skills');
      else p.set('skills', ALL_SKILLS.filter(s => current.has(s)).join(','));
    });
  }, [update]);

  const setObjective = useCallback((o: Objective) => {
    update(p => {
      if (o === 'balanced') p.delete('obj');
      else p.set('obj', o);
    });
  }, [update]);

  const toggleRoute = useCallback((route: RouteLabel) => {
    update(p => {
      const current = parseRoutes(p);
      if (current.has(route)) current.delete(route);
      else current.add(route);
      if (current.size === ALL_ROUTES.length) p.delete('routes');
      else p.set('routes', ALL_ROUTES.filter(r => current.has(r)).map(r => ROUTE_SLUG[r]).join(','));
    });
  }, [update]);

  const toggleNonPareto = useCallback(() => {
    update(p => (p.get('all') === '1' ? p.delete('all') : p.set('all', '1')));
  }, [update]);

  const toggleLowVolume = useCallback(() => {
    update(p => (p.get('lowvol') === '1' ? p.delete('lowvol') : p.set('lowvol', '1')));
  }, [update]);

  return {
    selectedSkills,
    objective,
    enabledRoutes,
    showNonPareto,
    showLowVolume,
    toggleSkill,
    setObjective,
    toggleRoute,
    toggleNonPareto,
    toggleLowVolume,
  };
}
