import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchLatest, fetchMappingWithIcons, PriceInfo } from './lib/prices';
import { ALL_RECIPES } from './data';
import { ALL_ROUTES, ALL_SKILLS, RouteLabel, Skill } from './engine/model';
import { enumerateAllStrategies } from './engine/enumerate';
import { evaluateStrategies } from './engine/evaluate';
import { queryStrategies } from './engine/query';
import Controls from './components/Controls';
import BestPicks from './components/BestPicks';
import ParetoChart from './components/ParetoChart';
import ResultsTable from './components/ResultsTable';

// Enumeration is price- and level-independent: do it once per app load.
const ALL_STRATEGIES = enumerateAllStrategies(ALL_RECIPES);

type PriceCache = {
  nameToId: Map<string, number>;
  nameToIcon: Map<string, string>;
  latest: Map<number, PriceInfo>;
};

export default function App() {
  const [level, setLevel] = useState(55);
  const [enabledRoutes, setEnabledRoutes] = useState<Set<RouteLabel>>(new Set(ALL_ROUTES));
  const [showNonPareto, setShowNonPareto] = useState(false);
  const [showLowVolume, setShowLowVolume] = useState(false);

  const [prices, setPrices] = useState<PriceCache | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [autoRefreshSecondsLeft, setAutoRefreshSecondsLeft] = useState<number | null>(null);

  // Fetch GE prices once on mount
  useEffect(() => {
    (async () => {
      try {
        const [{ nameToId, nameToIcon }, latest] = await Promise.all([fetchMappingWithIcons(), fetchLatest()]);
        setPrices({ nameToId, nameToIcon, latest });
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
      const latest = await fetchLatest();
      setPrices(prev => prev ? { ...prev, latest } : prev);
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

  // Evaluate all strategies whenever prices change
  const evaluated = useMemo(
    () => (prices ? evaluateStrategies(ALL_STRATEGIES, prices.nameToId, prices.latest) : []),
    [prices],
  );

  // Until the full per-skill level UI lands, gate on smithing only
  // (gathering assumed available, as the old mine source was).
  const userLevels = useMemo(() => {
    const levels = Object.fromEntries(ALL_SKILLS.map(s => [s, 99])) as Record<Skill, number>;
    levels.smithing = level;
    return levels;
  }, [level]);

  const query = useMemo(
    () =>
      queryStrategies(evaluated, {
        userLevels,
        selectedSkills: new Set<Skill>(['smithing']),
        enabledRoutes,
        includeLowVolume: showLowVolume,
      }),
    [evaluated, userLevels, enabledRoutes, showLowVolume],
  );

  function toggleRoute(r: RouteLabel) {
    setEnabledRoutes(prev => {
      const next = new Set(prev);
      if (next.has(r)) next.delete(r);
      else next.add(r);
      return next;
    });
  }

  return (
    <div className="app">
      <h1 className="app-title">OSRS <span>Smithing</span> Pareto</h1>

      <details className="how-it-works">
        <summary>How does this work?</summary>

        <p className="faq-q">Where do the numbers come from?</p>
        <p className="faq-a">
          Prices come live from the OSRS Grand Exchange API. For each smithable item at your level, we work out
          profit/hr and xp/hr for every way of getting the inputs: buying them, crafting intermediate items
          yourself, or gathering raw materials.
        </p>

        <p className="faq-q">What's the Pareto front?</p>
        <p className="faq-a">
          The chart and table plot every strategy on a profit-vs-xp grid. The Pareto front is the set of
          strategies where no other strategy beats them on both profit and xp at once — anything not on the front
          is strictly worse than something else, so it's hidden by default.
        </p>

        <p className="faq-q">How are best picks chosen?</p>
        <p className="faq-a">
          All three are picked from the Pareto front: Best XP maximises xp/hr, Best GP maximises profit/hr, and
          Balanced is the highest-xp front strategy that still turns a profit. Items with few sell-side trades in
          the last 5 minutes are excluded by default since they're hard to sell at the listed price.
        </p>

        <p className="faq-q">Is this realistic?</p>
        <p className="faq-a">
          No — treat these numbers as a theoretical ceiling, not what you'll actually get. They assume 100% uptime:
          no banking trips, no walking to a furnace/anvil, no breaks, and instant perfect clicks every action with
          zero reaction delay. They also ignore the GE's 2% sale tax, buy/sell limits (a few thousand units per 4
          hours per item), and price impact — buying or selling in bulk moves the price away from the quoted
          figure, especially for low-volume items. Mining numbers assume a good ore spot with no competition, and
          smelting assumes Iron is smelted with a ring of forging (100% success) rather than the unboosted ~50%
          fail rate. Real xp/hr and gp/hr will be lower, particularly for high-volume "Best GP" picks where you'd
          exhaust the realistic market well before clearing an hour at the listed rate.
        </p>
      </details>

      <Controls
        level={level}
        onLevel={setLevel}
        enabledRoutes={enabledRoutes}
        onToggleRoute={toggleRoute}
        onRefresh={refreshPrices}
        refreshing={refreshing}
        showNonPareto={showNonPareto}
        onToggleNonPareto={() => setShowNonPareto(v => !v)}
        showLowVolume={showLowVolume}
        onToggleLowVolume={() => setShowLowVolume(v => !v)}
        autoRefresh={autoRefresh}
        onToggleAutoRefresh={() => setAutoRefresh(v => !v)}
        autoRefreshSecondsLeft={autoRefreshSecondsLeft}
      />

      {loading && <div className="status">Loading GE prices…</div>}
      {error   && <div className="status error">{error}</div>}

      {!loading && !error && prices && (
        <>
          <BestPicks query={query} nameToIcon={prices.nameToIcon} nameToId={prices.nameToId} latest={prices.latest} />
          <ParetoChart query={query} showNonPareto={showNonPareto} nameToIcon={prices.nameToIcon} />
          <ResultsTable query={query} nameToIcon={prices.nameToIcon} nameToId={prices.nameToId} showNonPareto={showNonPareto} />
        </>
      )}
    </div>
  );
}
