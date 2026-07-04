// Per-skill user levels, persisted to localStorage. Default 99 everywhere so
// the site shows everything until the user narrows it down.

import { useCallback, useState } from 'react';
import { ALL_SKILLS, Skill } from '../engine/model';

const STORAGE_KEY = 'osrs-pareto:levels';

function defaultLevels(): Record<Skill, number> {
  return Object.fromEntries(ALL_SKILLS.map(s => [s, 99])) as Record<Skill, number>;
}

function load(): Record<Skill, number> {
  const levels = defaultLevels();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Record<Skill, number>>;
      for (const skill of ALL_SKILLS) {
        const v = parsed[skill];
        if (typeof v === 'number' && v >= 1 && v <= 99) levels[skill] = Math.floor(v);
      }
    }
  } catch {
    // corrupted storage — fall back to defaults
  }
  return levels;
}

function persist(next: Record<Skill, number>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage unavailable — state still works for the session
  }
}

export function useUserLevels(): [
  Record<Skill, number>,
  (skill: Skill, level: number) => void,
  (levels: Partial<Record<Skill, number>>) => void,
] {
  const [levels, setLevels] = useState<Record<Skill, number>>(load);

  const setLevel = useCallback((skill: Skill, level: number) => {
    const clamped = Math.min(99, Math.max(1, Math.floor(level)));
    setLevels(prev => {
      const next = { ...prev, [skill]: clamped };
      persist(next);
      return next;
    });
  }, []);

  const setAllLevels = useCallback((incoming: Partial<Record<Skill, number>>) => {
    setLevels(prev => {
      const next = { ...prev, ...incoming };
      persist(next);
      return next;
    });
  }, []);

  return [levels, setLevel, setAllLevels];
}
