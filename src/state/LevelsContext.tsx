// Per-skill user levels + cooking gauntlets, persisted to localStorage and
// shared app-wide via context so strategy evaluation can depend on them.
// Levels default to 99 so the site shows everything until narrowed down.

import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { ALL_SKILLS, Skill } from '../engine/model';
import { EvalContext } from '../engine/burn';
import { ALL_QUESTS } from '../data';

const STORAGE_KEY = 'osrs-pareto:levels';
const GAUNTLETS_KEY = 'osrs-pareto:gauntlets';
// Stores quests the user has NOT completed; everything else defaults to
// completed so the site shows everything until narrowed down (like levels).
const QUESTS_INCOMPLETE_KEY = 'osrs-pareto:quests-incomplete';

function defaultLevels(): Record<Skill, number> {
  return Object.fromEntries(ALL_SKILLS.map(s => [s, 99])) as Record<Skill, number>;
}

function loadLevels(): Record<Skill, number> {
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

function loadGauntlets(): boolean {
  try {
    return localStorage.getItem(GAUNTLETS_KEY) === '1';
  } catch {
    return false;
  }
}

function loadCompletedQuests(): Set<string> {
  try {
    const raw = localStorage.getItem(QUESTS_INCOMPLETE_KEY);
    const incomplete = new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
    return new Set(ALL_QUESTS.filter(q => !incomplete.has(q)));
  } catch {
    return new Set(ALL_QUESTS);
  }
}

function persist(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // storage unavailable — state still works for the session
  }
}

interface LevelsState {
  levels: Record<Skill, number>;
  setLevel: (skill: Skill, level: number) => void;
  setAllLevels: (levels: Partial<Record<Skill, number>>) => void;
  gauntlets: boolean;
  toggleGauntlets: () => void;
  completedQuests: Set<string>;
  toggleQuest: (quest: string) => void;
}

const LevelsContext = createContext<LevelsState | null>(null);

export function LevelsProvider({ children }: { children: ReactNode }) {
  const [levels, setLevels] = useState<Record<Skill, number>>(loadLevels);
  const [gauntlets, setGauntlets] = useState<boolean>(loadGauntlets);
  const [completedQuests, setCompletedQuests] = useState<Set<string>>(loadCompletedQuests);

  const setLevel = useCallback((skill: Skill, level: number) => {
    const clamped = Math.min(99, Math.max(1, Math.floor(level)));
    setLevels(prev => {
      const next = { ...prev, [skill]: clamped };
      persist(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const setAllLevels = useCallback((incoming: Partial<Record<Skill, number>>) => {
    setLevels(prev => {
      const next = { ...prev, ...incoming };
      persist(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const toggleGauntlets = useCallback(() => {
    setGauntlets(prev => {
      const next = !prev;
      persist(GAUNTLETS_KEY, next ? '1' : '0');
      return next;
    });
  }, []);

  const toggleQuest = useCallback((quest: string) => {
    setCompletedQuests(prev => {
      const next = new Set(prev);
      if (next.has(quest)) next.delete(quest);
      else next.add(quest);
      const incomplete = ALL_QUESTS.filter(q => !next.has(q));
      persist(QUESTS_INCOMPLETE_KEY, JSON.stringify(incomplete));
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ levels, setLevel, setAllLevels, gauntlets, toggleGauntlets, completedQuests, toggleQuest }),
    [levels, setLevel, setAllLevels, gauntlets, toggleGauntlets, completedQuests, toggleQuest],
  );

  return <LevelsContext.Provider value={value}>{children}</LevelsContext.Provider>;
}

function useLevelsState(): LevelsState {
  const ctx = useContext(LevelsContext);
  if (!ctx) throw new Error('useUserLevels must be used inside LevelsProvider');
  return ctx;
}

export function useUserLevels(): [
  Record<Skill, number>,
  (skill: Skill, level: number) => void,
  (levels: Partial<Record<Skill, number>>) => void,
] {
  const { levels, setLevel, setAllLevels } = useLevelsState();
  return [levels, setLevel, setAllLevels];
}

export function useCookingGauntlets(): [boolean, () => void] {
  const { gauntlets, toggleGauntlets } = useLevelsState();
  return [gauntlets, toggleGauntlets];
}

export function useCompletedQuests(): [Set<string>, (quest: string) => void] {
  const { completedQuests, toggleQuest } = useLevelsState();
  return [completedQuests, toggleQuest];
}

/** The level-dependent inputs evaluation needs, memoised for use as a dep. */
export function useEvalContext(): EvalContext {
  const { levels, gauntlets } = useLevelsState();
  const cookingLevel = levels.cooking;
  const craftingLevel = levels.crafting;
  return useMemo(
    () => ({ cookingLevel, craftingLevel, gauntlets }),
    [cookingLevel, craftingLevel, gauntlets],
  );
}
