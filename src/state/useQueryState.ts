// Query state (target skills, objective, filters) mirrored into the hash
// route's search params so views are shareable.

import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ALL_ROUTES,
  ALL_SKILLS,
  PRODUCTION_SKILLS,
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

  const selectedSkills = useMemo(() => {
    const raw = params.get('skills');
    if (!raw) return new Set<Skill>(PRODUCTION_SKILLS);
    const parsed = raw.split(',').filter((s): s is Skill => (ALL_SKILLS as string[]).includes(s));
    return new Set<Skill>(parsed.length > 0 ? parsed : PRODUCTION_SKILLS);
  }, [params]);

  const objective = useMemo<Objective>(() => {
    const raw = params.get('obj');
    return raw === 'xp' || raw === 'gp' || raw === 'balanced' ? raw : 'balanced';
  }, [params]);

  const enabledRoutes = useMemo(() => {
    const raw = params.get('routes');
    if (!raw) return new Set<RouteLabel>(ALL_ROUTES);
    const parsed = raw.split(',').map(s => SLUG_ROUTE[s]).filter((r): r is RouteLabel => r != null);
    return new Set<RouteLabel>(parsed.length > 0 ? parsed : ALL_ROUTES);
  }, [params]);

  const showNonPareto = params.get('all') === '1';
  const showLowVolume = params.get('lowvol') === '1';

  const update = useCallback(
    (mutate: (p: URLSearchParams) => void) => {
      setParams(prev => {
        const next = new URLSearchParams(prev);
        mutate(next);
        return next;
      }, { replace: true });
    },
    [setParams],
  );

  const toggleSkill = useCallback((skill: Skill) => {
    update(p => {
      const current = new Set(selectedSkills);
      if (current.has(skill)) current.delete(skill);
      else current.add(skill);
      if (current.size === 0) return; // keep at least one skill selected
      const isDefault =
        current.size === PRODUCTION_SKILLS.length && PRODUCTION_SKILLS.every(s => current.has(s));
      if (isDefault) p.delete('skills');
      else p.set('skills', ALL_SKILLS.filter(s => current.has(s)).join(','));
    });
  }, [update, selectedSkills]);

  const setObjective = useCallback((o: Objective) => {
    update(p => {
      if (o === 'balanced') p.delete('obj');
      else p.set('obj', o);
    });
  }, [update]);

  const toggleRoute = useCallback((route: RouteLabel) => {
    update(p => {
      const current = new Set(enabledRoutes);
      if (current.has(route)) current.delete(route);
      else current.add(route);
      if (current.size === ALL_ROUTES.length) p.delete('routes');
      else p.set('routes', ALL_ROUTES.filter(r => current.has(r)).map(r => ROUTE_SLUG[r]).join(','));
    });
  }, [update, enabledRoutes]);

  const toggleNonPareto = useCallback(() => {
    update(p => (showNonPareto ? p.delete('all') : p.set('all', '1')));
  }, [update, showNonPareto]);

  const toggleLowVolume = useCallback(() => {
    update(p => (showLowVolume ? p.delete('lowvol') : p.set('lowvol', '1')));
  }, [update, showLowVolume]);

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
