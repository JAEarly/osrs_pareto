import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { usePrices } from "../state/PriceContext";
import { useUserLevels, useCompletedQuests } from "../state/LevelsContext";
import { LOW_VOLUME_THRESHOLD, meetsLevels, meetsQuests } from "../engine/evaluate";
import { ALL_SKILLS, Skill } from "../engine/model";
import { paretoFront } from "../engine/pareto";
import { StrategyRow } from "../engine/query";
import { iconUrl, itemWikiUrl } from "../lib/prices";
import { fmt, recipeNumbers } from "../lib/format";
import ParetoChart from "../components/ParetoChart";
import StrategyCard from "../components/StrategyCard";
import StrategiesTable from "../components/StrategiesTable";

export default function ItemDetailPage() {
  const { name } = useParams<{ name: string }>();
  const item = decodeURIComponent(name ?? "");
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
  const [levels] = useUserLevels();
  const [completedQuests] = useCompletedQuests();
  const isAvailable = (s: { levelReqs: Partial<Record<Skill, number>>; questReqs: string[] }) =>
    meetsLevels(s.levelReqs, levels) && meetsQuests(s.questReqs, completedQuests);
  const [showLocked, setShowLocked] = useState(true);
  const [showNonPareto, setShowNonPareto] = useState(false);
  const [showLowVolume, setShowLowVolume] = useState(false);

  // Numbered off the full unfiltered strategy list (not just this item's),
  // so a route's recipe number matches the one shown in the summary table.
  const recipeNumber = useMemo(() => recipeNumbers(evaluated), [evaluated]);

  const strategies = useMemo(() => evaluated.filter((s) => s.targetItem === item), [evaluated, item]);

  const xpSkills = useMemo(() => {
    const present = new Set<Skill>();
    strategies.forEach((s) => Object.keys(s.xpPerHour).forEach((k) => present.add(k as Skill)));
    return ALL_SKILLS.filter((sk) => present.has(sk));
  }, [strategies]);

  const totalXp = (s: (typeof strategies)[number]) =>
    Object.values(s.xpPerHour).reduce((sum, xp) => sum + (xp ?? 0), 0);

  const lockedCount = strategies.filter((s) => !isAvailable(s)).length;
  const lowVolumeCount = strategies.filter((s) => s.volume < LOW_VOLUME_THRESHOLD).length;

  // Pareto front over the currently visible strategies (like the main page,
  // where the front is computed after level filtering), so the chart's front
  // line only connects plotted points.
  const { rows, front } = useMemo(() => {
    const rows: StrategyRow[] = strategies
      .filter((s) => showLocked || isAvailable(s))
      .filter((s) => showLowVolume || s.volume >= LOW_VOLUME_THRESHOLD)
      .map((s) => ({ ...s, xpSel: totalXp(s) }));
    const front = new Set(
      paretoFront(
        rows,
        (r) => r.profitPerHour,
        (r) => r.xpSel,
      ).map((r) => r.key),
    );
    return { rows, front };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strategies, showLocked, showLowVolume, levels, completedQuests]);

  if (loading) return <div className="status">Loading GE prices…</div>;
  if (error) return <div className="status error">{error}</div>;

  const itemId = nameToId.get(item);
  const info = itemId != null ? latest.get(itemId) : undefined;
  const iconHash = nameToIcon.get(item);

  const nonParetoCount = rows.filter((r) => !front.has(r.key)).length;
  const shown = rows.filter((r) => showNonPareto || front.has(r.key));

  return (
    <>
      <div className="item-detail-header">
        <div className="item-detail-title">
          {iconHash && <img src={iconUrl(iconHash)} alt="" width={32} height={32} />}
          <h2>{item}</h2>
          {itemId != null && (
            <a className="wiki-link item-detail-wiki" href={itemWikiUrl(itemId)} target="_blank" rel="noreferrer">
              GE ↗
            </a>
          )}
        </div>
        <div className="item-detail-meta">
          {info && (
            <>
              <span>Sells @ {fmt(info.low)} gp</span>
              <span className={info.lowVolume + info.highVolume < LOW_VOLUME_THRESHOLD ? "volume-warn" : undefined}>
                {fmt(info.lowVolume + info.highVolume)} trades/5min
                {info.lowVolume + info.highVolume < LOW_VOLUME_THRESHOLD ? " (low volume — hard to trade at this price)" : ""}
              </span>
            </>
          )}
          <Link className="wiki-link" to="/">
            ← back to summary
          </Link>
        </div>
      </div>

      {strategies.length === 0 && (
        <div className="status">
          No recipes produce <strong>{item}</strong> (or its inputs have no GE price data).
        </div>
      )}

      <div className="checkbox-group options-row item-detail-toggle">
        {lockedCount > 0 && (
          <label className="checkbox-label">
            <input type="checkbox" checked={showLocked} onChange={() => setShowLocked((v) => !v)} />
            Show {lockedCount} strateg{lockedCount === 1 ? "y" : "ies"} above your levels
          </label>
        )}

        {nonParetoCount > 0 && (
          <label className="checkbox-label">
            <input type="checkbox" checked={showNonPareto} onChange={() => setShowNonPareto((v) => !v)} />
            Show non-Pareto
          </label>
        )}

        {lowVolumeCount > 0 && (
          <label className="checkbox-label">
            <input type="checkbox" checked={showLowVolume} onChange={() => setShowLowVolume((v) => !v)} />
            Show {lowVolumeCount} low-volume strateg{lowVolumeCount === 1 ? "y" : "ies"}
          </label>
        )}

        <label className="checkbox-label">
          <input type="checkbox" checked={autoRefresh} onChange={toggleAutoRefresh} />
          Auto-refresh
        </label>
        <span className="auto-refresh-countdown">
          {autoRefresh && autoRefreshSecondsLeft != null ? `${autoRefreshSecondsLeft}s` : ""}
        </span>
        <button type="button" className="refresh-btn" onClick={refreshPrices} disabled={refreshing}>
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {rows.length > 0 && (
        <ParetoChart
          query={{ rows, front }}
          showNonPareto={showNonPareto}
          nameToIcon={nameToIcon}
          recipeNumber={recipeNumber}
        />
      )}

      {shown.length > 0 && (
        <div className="table-panel">
          <StrategiesTable
            rows={shown}
            xpTotal={(s) => (s as StrategyRow).xpSel}
            xpSkills={xpSkills}
            nameToIcon={nameToIcon}
            defaultSortKey="route"
            expandable={{
              recipeNumber,
              userLevels: levels,
              renderDetail: (s) => (
                <StrategyCard
                  strategy={s}
                  nameToIcon={nameToIcon}
                  nameToId={nameToId}
                  latest={latest}
                  userLevels={levels}
                  locked={!isAvailable(s)}
                />
              ),
            }}
          />
        </div>
      )}
    </>
  );
}
