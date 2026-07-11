// Shared GE price cache + evaluated strategies, one instance for all pages.

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { fetchLatest, fetchMappingWithIcons, PriceInfo } from '../lib/prices';
import { ALL_RECIPES } from '../data';
import { EvaluatedStrategy } from '../engine/model';
import { enumerateAllStrategies } from '../engine/enumerate';
import { evaluateStrategies } from '../engine/evaluate';
import { useEvalContext } from './LevelsContext';

// Enumeration is price- and level-independent: once per app load.
// (Evaluation is not — cooking burn depends on level + gauntlets.)
export const ALL_STRATEGIES = enumerateAllStrategies(ALL_RECIPES);

interface PriceState {
  nameToId: Map<string, number>;
  nameToIcon: Map<string, string>;
  latest: Map<number, PriceInfo>;
  evaluated: EvaluatedStrategy[];
  loading: boolean;
  error: string | null;
  refreshing: boolean;
  refreshPrices: () => void;
  autoRefresh: boolean;
  toggleAutoRefresh: () => void;
  autoRefreshSecondsLeft: number | null;
}

const EMPTY_IDS = new Map<string, number>();
const EMPTY_ICONS = new Map<string, string>();
const EMPTY_PRICES = new Map<number, PriceInfo>();

const PriceContext = createContext<PriceState | null>(null);

export function PriceProvider({ children }: { children: ReactNode }) {
  const [maps, setMaps] = useState<{ nameToId: Map<string, number>; nameToIcon: Map<string, string> } | null>(null);
  const [latest, setLatest] = useState<Map<number, PriceInfo> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [autoRefreshSecondsLeft, setAutoRefreshSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [mapping, prices] = await Promise.all([fetchMappingWithIcons(), fetchLatest()]);
        setMaps(mapping);
        setLatest(prices);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load GE prices');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Manual refresh (mapping is static, so only latest)
  const refreshPrices = useCallback(async () => {
    setRefreshing(true);
    try {
      setLatest(await fetchLatest());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to refresh GE prices');
    } finally {
      setRefreshing(false);
    }
  }, []);

  // Auto-refresh every 60s with a visible countdown
  useEffect(() => {
    if (!autoRefresh) {
      setAutoRefreshSecondsLeft(null);
      return;
    }
    setAutoRefreshSecondsLeft(60);
    const id = setInterval(() => {
      setAutoRefreshSecondsLeft(prev => {
        if (prev == null || prev <= 1) {
          refreshPrices();
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [autoRefresh, refreshPrices]);

  const evalCtx = useEvalContext();
  const evaluated = useMemo(
    () => (maps && latest ? evaluateStrategies(ALL_STRATEGIES, maps.nameToId, latest, evalCtx) : []),
    [maps, latest, evalCtx],
  );

  const value: PriceState = useMemo(
    () => ({
      nameToId: maps?.nameToId ?? EMPTY_IDS,
      nameToIcon: maps?.nameToIcon ?? EMPTY_ICONS,
      latest: latest ?? EMPTY_PRICES,
      evaluated,
      loading,
      error,
      refreshing,
      refreshPrices,
      autoRefresh,
      toggleAutoRefresh: () => setAutoRefresh(v => !v),
      autoRefreshSecondsLeft,
    }),
    [maps, latest, evaluated, loading, error, refreshing, refreshPrices, autoRefresh, autoRefreshSecondsLeft],
  );

  return <PriceContext.Provider value={value}>{children}</PriceContext.Provider>;
}

export function usePrices(): PriceState {
  const ctx = useContext(PriceContext);
  if (!ctx) throw new Error('usePrices must be used inside PriceProvider');
  return ctx;
}
