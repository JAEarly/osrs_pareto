import { useMemo } from "react";
import { queryStrategies } from "../engine/query";
import { usePrices } from "../state/PriceContext";
import { useUserLevels, useCompletedQuests } from "../state/LevelsContext";
import { useQueryState } from "../state/useQueryState";
import { disambiguateItemNames } from "../lib/format";
import QueryControls from "../components/QueryControls";
import BestPicks from "../components/BestPicks";
import ParetoChart from "../components/ParetoChart";
import ResultsTable from "../components/ResultsTable";

export default function SummaryPage() {
  const {
    nameToId,
    nameToIcon,
    latest,
    evaluated,
    loading,
    error,
    refreshing,
    refreshPrices,
    autoRefresh,
    toggleAutoRefresh,
    autoRefreshSecondsLeft,
  } = usePrices();

  const [levels, , setAllLevels] = useUserLevels();
  const [completedQuests, toggleQuest] = useCompletedQuests();
  const queryState = useQueryState();
  const { selectedSkills, enabledRoutes, showNonPareto, showLowVolume } = queryState;

  const query = useMemo(
    () =>
      queryStrategies(evaluated, {
        userLevels: levels,
        selectedSkills,
        enabledRoutes,
        includeLowVolume: showLowVolume,
        completedQuests,
      }),
    [evaluated, levels, selectedSkills, enabledRoutes, showLowVolume, completedQuests],
  );

  // Numbered off the full unfiltered strategy list so recipe numbers stay
  // consistent with the ones shown on each item's detail page.
  const itemDisplayName = useMemo(() => disambiguateItemNames(evaluated), [evaluated]);

  return (
    <>
      <details className="how-it-works">
        <summary>How does this work?</summary>

        <p className="faq-q">Where do the numbers come from?</p>
        <p className="faq-a">
          Prices come live from the OSRS Grand Exchange API. For each craftable item at your levels, we work out
          profit/hr and xp/hr for every way of getting the inputs: buying them, crafting intermediate items yourself, or
          gathering raw materials. When you count xp towards multiple skills, only strategies that train <em>every</em>{" "}
          selected skill qualify — mining + smithing + fletching means arrows from ore you mined, not from bought bars.
        </p>

        <p className="faq-q">What's the Pareto front?</p>
        <p className="faq-a">
          The chart and table plot every strategy on a profit-vs-xp grid. The Pareto front is the set of strategies
          where no other strategy beats them on both profit and xp at once — anything not on the front is strictly worse
          than something else, so it's hidden by default.
        </p>

        <p className="faq-q">How are best picks chosen?</p>
        <p className="faq-a">
          All three are picked from the Pareto front: Best XP maximises xp/hr summed over the skills you're counting,
          Best GP maximises profit/hr, and Balanced is the highest-xp front strategy that still turns a profit. Items
          with few sell-side trades in the last 5 minutes are excluded by default since they're hard to sell at the
          listed price.
        </p>

        <p className="faq-q">Is this realistic?</p>
        <p className="faq-a">
          Partially — treat these numbers as a theoretical ceiling, not what you'll actually get. Profit does include
          the GE's 2% sale tax and NPC tanning fees, but the numbers still assume 100% uptime: no banking trips, no
          walking between spots, no breaks, and instant perfect clicks every action with zero reaction delay. They also
          ignore buy/sell limits (a few thousand units per 4 hours per item) and price impact — buying or selling in
          bulk moves the price away from the quoted figure, especially for low-volume items. Gathering rates assume a
          good spot with no competition, and smelting assumes Iron is smelted with a ring of forging (100% success).
          Cooking does account for burning: burn chance falls linearly with your Cooking level until the food's
          stop-burn level (toggle cooking gauntlets in the levels panel), and a burnt attempt wastes the ingredients and
          gives no xp. Real xp/hr and gp/hr will be lower, particularly for high-volume "Best GP" picks where you'd
          exhaust the realistic market well before clearing an hour at the listed rate.
        </p>
      </details>

      <QueryControls
        query={queryState}
        levels={levels}
        onSetAllLevels={setAllLevels}
        completedQuests={completedQuests}
        onToggleQuest={toggleQuest}
        onRefresh={refreshPrices}
        refreshing={refreshing}
        autoRefresh={autoRefresh}
        onToggleAutoRefresh={toggleAutoRefresh}
        autoRefreshSecondsLeft={autoRefreshSecondsLeft}
      />

      {loading && <div className="status">Loading GE prices…</div>}
      {error && <div className="status error">{error}</div>}

      {!loading && !error && query.rows.length === 0 && <div className="status">No strategies available</div>}

      {!loading && !error && (
        <>
          <BestPicks
            query={query}
            nameToIcon={nameToIcon}
            nameToId={nameToId}
            latest={latest}
            itemDisplayName={itemDisplayName}
          />
          <ParetoChart query={query} showNonPareto={showNonPareto} nameToIcon={nameToIcon} />
          <ResultsTable
            query={query}
            nameToIcon={nameToIcon}
            showNonPareto={showNonPareto}
            selectedSkills={[...selectedSkills]}
            itemDisplayName={itemDisplayName}
          />
        </>
      )}
    </>
  );
}
