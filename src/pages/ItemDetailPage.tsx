import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { usePrices } from '../state/PriceContext';
import { useUserLevels } from '../state/useUserLevels';
import { LOW_VOLUME_THRESHOLD, meetsLevels } from '../engine/evaluate';
import { iconUrl, itemWikiUrl } from '../lib/prices';
import { fmt } from '../lib/format';
import StrategyCard from '../components/StrategyCard';

export default function ItemDetailPage() {
  const { name } = useParams<{ name: string }>();
  const item = decodeURIComponent(name ?? '');
  const { nameToId, nameToIcon, latest, evaluated, loading, error } = usePrices();
  const [levels] = useUserLevels();
  const [showLocked, setShowLocked] = useState(true);

  const strategies = useMemo(
    () =>
      evaluated
        .filter(s => s.targetItem === item)
        .sort((a, b) => b.profitPerHour - a.profitPerHour),
    [evaluated, item],
  );

  if (loading) return <div className="status">Loading GE prices…</div>;
  if (error) return <div className="status error">{error}</div>;

  const itemId = nameToId.get(item);
  const info = itemId != null ? latest.get(itemId) : undefined;
  const iconHash = nameToIcon.get(item);

  const available = strategies.filter(s => meetsLevels(s.levelReqs, levels));
  const locked = strategies.filter(s => !meetsLevels(s.levelReqs, levels));
  const shown = showLocked ? strategies : available;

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

      <div className="strategy-grid">
        {shown.map(s => (
          <StrategyCard
            key={s.key}
            strategy={s}
            nameToIcon={nameToIcon}
            nameToId={nameToId}
            latest={latest}
            userLevels={levels}
            locked={!meetsLevels(s.levelReqs, levels)}
          />
        ))}
      </div>
    </>
  );
}
