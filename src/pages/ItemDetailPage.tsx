import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { usePrices } from '../state/PriceContext';
import { useUserLevels, useCompletedQuests } from '../state/LevelsContext';
import { LOW_VOLUME_THRESHOLD, meetsLevels, meetsQuests } from '../engine/evaluate';
import { ALL_SKILLS, Skill } from '../engine/model';
import { paretoFront } from '../engine/pareto';
import { iconUrl, itemWikiUrl } from '../lib/prices';
import { fmt, recipeNumbers } from '../lib/format';
import StrategyCard from '../components/StrategyCard';
import StrategiesTable from '../components/StrategiesTable';

export default function ItemDetailPage() {
  const { name } = useParams<{ name: string }>();
  const item = decodeURIComponent(name ?? '');
  const { nameToId, nameToIcon, latest, evaluated, loading, error } = usePrices();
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

  const strategies = useMemo(
    () => evaluated.filter(s => s.targetItem === item),
    [evaluated, item],
  );

  const xpSkills = useMemo(() => {
    const present = new Set<Skill>();
    strategies.forEach(s => Object.keys(s.xpPerHour).forEach(k => present.add(k as Skill)));
    return ALL_SKILLS.filter(sk => present.has(sk));
  }, [strategies]);

  const totalXp = (s: (typeof strategies)[number]) =>
    Object.values(s.xpPerHour).reduce((sum, xp) => sum + (xp ?? 0), 0);

  const front = useMemo(
    () => new Set(paretoFront(strategies, s => s.profitPerHour, totalXp).map(s => s.key)),
    [strategies],
  );

  if (loading) return <div className="status">Loading GE prices…</div>;
  if (error) return <div className="status error">{error}</div>;

  const itemId = nameToId.get(item);
  const info = itemId != null ? latest.get(itemId) : undefined;
  const iconHash = nameToIcon.get(item);

  const available = strategies.filter(isAvailable);
  const locked = strategies.filter(s => !isAvailable(s));

  const nonParetoCount = strategies.filter(s => !front.has(s.key)).length;
  const lowVolumeCount = strategies.filter(s => s.volume < LOW_VOLUME_THRESHOLD).length;

  const shown = (showLocked ? strategies : available)
    .filter(s => showNonPareto || front.has(s.key))
    .filter(s => showLowVolume || s.volume >= LOW_VOLUME_THRESHOLD);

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
              <span className={info.lowVolume < LOW_VOLUME_THRESHOLD ? 'volume-warn' : undefined}>
                {fmt(info.lowVolume)} sells/5min
                {info.lowVolume < LOW_VOLUME_THRESHOLD ? ' (low volume — hard to sell at this price)' : ''}
              </span>
            </>
          )}
          <Link className="wiki-link" to="/">← back to summary</Link>
        </div>
      </div>

      {strategies.length === 0 && (
        <div className="status">
          No recipes produce <strong>{item}</strong> (or its inputs have no GE price data).
        </div>
      )}

      {locked.length > 0 && (
        <label className="checkbox-label item-detail-toggle">
          <input type="checkbox" checked={showLocked} onChange={() => setShowLocked(v => !v)} />
          Show {locked.length} strateg{locked.length === 1 ? 'y' : 'ies'} above your levels
        </label>
      )}

      {nonParetoCount > 0 && (
        <label className="checkbox-label item-detail-toggle">
          <input type="checkbox" checked={showNonPareto} onChange={() => setShowNonPareto(v => !v)} />
          Show {nonParetoCount} strateg{nonParetoCount === 1 ? 'y' : 'ies'} not on the Pareto front
        </label>
      )}

      {lowVolumeCount > 0 && (
        <label className="checkbox-label item-detail-toggle">
          <input type="checkbox" checked={showLowVolume} onChange={() => setShowLowVolume(v => !v)} />
          Show {lowVolumeCount} low-volume strateg{lowVolumeCount === 1 ? 'y' : 'ies'}
        </label>
      )}

      {shown.length > 0 && (
        <div className="table-panel">
          <StrategiesTable
            rows={shown}
            xpTotal={totalXp}
            xpSkills={xpSkills}
            nameToIcon={nameToIcon}
            defaultSortKey="route"
            expandable={{
              recipeNumber,
              userLevels: levels,
              renderDetail: s => (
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
