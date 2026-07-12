import { useMemo } from "react";
import { queryStrategies } from "../engine/query";
import { usePrices } from "../state/PriceContext";
import { useUserLevels, useCompletedQuests } from "../state/LevelsContext";
import { useQueryState } from "../state/useQueryState";
import { disambiguateItemNames, recipeNumbers } from "../lib/format";
import { meetsLevels, meetsQuests } from "../engine/evaluate";
import { Skill } from "../engine/model";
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
  const recipeNumber = useMemo(() => recipeNumbers(evaluated), [evaluated]);
  const isAvailable = (s: { levelReqs: Partial<Record<Skill, number>>; questReqs: string[] }) =>
    meetsLevels(s.levelReqs, levels) && meetsQuests(s.questReqs, completedQuests);

  return (
    <>
      <details className="how-it-works">
        <summary>What is this?</summary>
        For production skils in OSRS, it generates Pareto fronts of profit and xp.
        <p className="faq-q">What's a Pareto front?</p>
        <p className="faq-a">
          When we have two things to optimise, e.g. profit and xp, we have to trade them off against each other. Is 20gp
          and 10xp better than 10gp and 20xp? Depends on preference. But both cases are better than 10gp and 10xp, and
          both cases are worse than 20gp and 20xp. The Pareto front is the set of options where no other options beats
          them on both profit and xp at once.
        </p>
        <p className="faq-q">How are best picks chosen?</p>
        <p className="faq-a">
          All three are picked from the Pareto front: Best XP maximises xp/hr summed over the skills you're counting,
          Best GP maximises profit/hr, and Balanced is the highest-xp front strategy that still turns a profit. Items
          with few sell-side trades in the last 5 minutes are excluded by default since they're hard to sell at the
          listed price.
        </p>
        <p className="faq-q">Where do the numbers come from?</p>
        <p className="faq-a">
          Prices come live from the OSRS Grand Exchange API. For each craftable item at your levels, we work out
          profit/hr and xp/hr for every way of getting the inputs: buying them, crafting intermediate items yourself, or
          gathering raw materials. When you count xp towards multiple skills, only strategies that train <em>every</em>{" "}
          selected skill qualify e.g. mining + smithing + fletching means arrows from ore you mined, not from bought
          bars.
        </p>
        <p className="faq-q">What do the gathering choices control?</p>
        <p className="faq-a">
          Each strategy sources its raw materials one of three ways: <em>Only buy</em> gets every input off the GE,{" "}
          <em>Buy or gather</em> mixes bought and self-gathered inputs, and <em>Gather everything</em> collects every
          raw material yourself with zero GE purchases. Untick a route to hide strategies that use it.
        </p>
        <p className="faq-q">What do items and quests control?</p>
        <p className="faq-a">
          Some recipes and burn rates depend on unlocks outside your skill levels. <em>Items available</em> toggles gear
          you own, like cooking gauntlets, which lower burn levels for some foods. <em>Quests completed</em> toggles
          quest rewards that new recipes.
        </p>
        <p className="faq-q">What does "Allow low-volume" control?</p>
        <p className="faq-a">
          Items with fewer than 10 sell-side trades in the last 5 minutes are excluded by default, since GE prices for
          thin markets are unreliable and you may not be able to sell at the listed price. Tick this on to include them
          anyway, but you may not be able to sell as this price straight away.
        </p>
        <p className="faq-q">What does "Item (2)" mean?</p>
        <p className="faq-a">
          Same item, different route to get there. When an item shows up more than once, e.g. steel bars from buying ore
          vs. mining it yourself, each strategy gets a number so you can tell them apart in the table and chart.
        </p>
        <p className="faq-q">Is this realistic?</p>
        <p className="faq-a">
          Not really. It's more as a theoretical study to compare trade-offs. Treat these numbers as a theoretical
          ceiling, not what you'll actually get if you follow the advice. Profit does include the GE's 2% sale tax and
          NPC tanning fees, but the numbers still assume 100% uptime: no banking trips, no walking between spots, no
          breaks, and instant perfect clicks every action with zero reaction delay. They also ignore buy/sell limits and
          price impact.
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
            nameToId={nameToId}
            latest={latest}
            showNonPareto={showNonPareto}
            selectedSkills={[...selectedSkills]}
            itemDisplayName={itemDisplayName}
            recipeNumber={recipeNumber}
            userLevels={levels}
            isAvailable={isAvailable}
          />
        </>
      )}
    </>
  );
}
