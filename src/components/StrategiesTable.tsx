import { Fragment, ReactNode, useState } from 'react';
import { Link } from 'react-router-dom';
import { EvaluatedStrategy, ROUTE_COLOR, SKILL_LABEL, Skill } from '../engine/model';
import { TICKS_PER_HOUR } from '../engine/evaluate';
import { iconUrl } from '../lib/prices';
import { fmt } from '../lib/format';
import { heatColor, gpHeatColor } from '../lib/color';

type SortKey = 'item' | 'route' | 'profit' | 'xp' | 'cost' | 'sellPrice' | 'volume' | `xp:${Skill}`;

export interface ItemColumnConfig {
  displayName: (s: EvaluatedStrategy) => string;
}

export interface ExpandableConfig {
  recipeNumber: Map<string, number>;
  userLevels: Partial<Record<Skill, number>>;
  renderDetail: (s: EvaluatedStrategy) => ReactNode;
}

interface Props {
  rows: EvaluatedStrategy[];
  xpTotal: (s: EvaluatedStrategy) => number;
  xpSkills: Skill[];
  nameToIcon: Map<string, string>;
  itemColumn?: ItemColumnConfig;
  expandable?: ExpandableConfig;
  defaultSortKey?: SortKey;
}

const costPerHour = (s: EvaluatedStrategy) => s.cycleCost * (s.cycleTicks > 0 ? TICKS_PER_HOUR / s.cycleTicks : 0);
const skillXp = (s: EvaluatedStrategy, skill: Skill) => s.xpPerHour[skill] ?? 0;

export default function StrategiesTable({
  rows,
  xpTotal,
  xpSkills,
  nameToIcon,
  itemColumn,
  expandable,
  defaultSortKey = 'xp',
}: Props) {
  const [sortKey, setSortKey] = useState<SortKey>(defaultSortKey);
  const [sortAsc, setSortAsc] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const minProfit = Math.min(...rows.map(r => r.profitPerHour));
  const maxProfit = Math.max(...rows.map(r => r.profitPerHour));
  const maxXp = Math.max(...rows.map(r => xpTotal(r)));
  const pRange = maxProfit - minProfit || 1;

  function handleSort(key: SortKey) {
    if (key === sortKey) setSortAsc(a => !a);
    else {
      setSortKey(key);
      setSortAsc(false);
    }
  }

  function arrow(key: SortKey) {
    if (key !== sortKey) return '';
    return sortAsc ? ' ↑' : ' ↓';
  }

  function toggleExpanded(key: string) {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const sorted = [...rows].sort((a, b) => {
    let cmp = 0;
    if (sortKey === 'item') cmp = (itemColumn?.displayName(a) ?? a.targetItem).localeCompare(itemColumn?.displayName(b) ?? b.targetItem);
    else if (sortKey === 'route') cmp = a.routeLabel.localeCompare(b.routeLabel);
    else if (sortKey === 'profit') cmp = a.profitPerHour - b.profitPerHour;
    else if (sortKey === 'xp') cmp = xpTotal(a) - xpTotal(b);
    else if (sortKey === 'cost') cmp = costPerHour(a) - costPerHour(b);
    else if (sortKey === 'sellPrice') cmp = a.sellPrice - b.sellPrice;
    else if (sortKey === 'volume') cmp = a.volume - b.volume;
    else if (sortKey.startsWith('xp:')) {
      const skill = sortKey.slice(3) as Skill;
      cmp = skillXp(a, skill) - skillXp(b, skill);
    }
    return sortAsc ? cmp : -cmp;
  });

  const colCount =
    (itemColumn ? 1 : 0) + (expandable ? 1 : 0) + 4 + xpSkills.length; // route, levels, profit, xp

  return (
    <table className="results-table">
      <thead>
        <tr>
          {expandable && <th />}
          {itemColumn && (
            <th className={sortKey === 'item' ? 'sorted' : ''} onClick={() => handleSort('item')}>
              Item{arrow('item')}
            </th>
          )}
          <th className={sortKey === 'route' ? 'sorted' : ''} onClick={() => handleSort('route')}>
            Route{arrow('route')}
          </th>
          <th>Required levels</th>
          <th className={sortKey === 'profit' ? 'sorted' : ''} onClick={() => handleSort('profit')}>
            Profit/hr{arrow('profit')}
          </th>
          <th className={sortKey === 'xp' ? 'sorted' : ''} onClick={() => handleSort('xp')}>
            Total xp/hr{arrow('xp')}
          </th>
          {xpSkills.map(sk => {
            const key: SortKey = `xp:${sk}`;
            return (
              <th key={sk} className={sortKey === key ? 'sorted' : ''} onClick={() => handleSort(key)}>
                {SKILL_LABEL[sk]} xp/hr{arrow(key)}
              </th>
            );
          })}
          <th className={sortKey === 'cost' ? 'sorted' : ''} onClick={() => handleSort('cost')}>
            Cost/hr{arrow('cost')}
          </th>
          <th className={sortKey === 'sellPrice' ? 'sorted' : ''} onClick={() => handleSort('sellPrice')}>
            Sell price{arrow('sellPrice')}
          </th>
          <th className={sortKey === 'volume' ? 'sorted' : ''} onClick={() => handleSort('volume')}>
            Sells/5min{arrow('volume')}
          </th>
        </tr>
      </thead>
      <tbody>
        {sorted.map(s => {
          const routeColor = ROUTE_COLOR[s.routeLabel];
          const xpN = xpTotal(s);
          const xpNorm = xpN / (maxXp || 1);
          const gpNorm = (s.profitPerHour - minProfit) / pRange;
          const levelEntries = Object.entries(s.levelReqs) as [Skill, number][];
          const locked = expandable ? levelEntries.some(([skill, lvl]) => (expandable.userLevels[skill] ?? 1) < lvl) : false;
          const isOpen = expandable ? expanded.has(s.key) : false;

          return (
            <Fragment key={s.key}>
              <tr
                className={locked ? 'locked' : undefined}
                onClick={expandable ? () => toggleExpanded(s.key) : undefined}
                style={expandable ? { cursor: 'pointer' } : undefined}
              >
                {expandable && <td>{isOpen ? '▾' : '▸'} #{expandable.recipeNumber.get(s.key)}</td>}
                {itemColumn && (
                  <td className="item-cell">
                    {nameToIcon.has(s.targetItem) && (
                      <img src={iconUrl(nameToIcon.get(s.targetItem)!)} alt="" width={20} height={20} className="item-icon" />
                    )}
                    <Link className="wiki-link" to={`/item/${encodeURIComponent(s.targetItem)}`}>
                      {itemColumn.displayName(s)}
                    </Link>
                  </td>
                )}
                <td>
                  <span className="badge" style={{ background: `${routeColor}26`, color: routeColor }}>
                    {s.routeLabel}
                  </span>
                </td>
                <td>
                  {levelEntries.map(([skill, lvl]) => {
                    const missing = expandable ? (expandable.userLevels[skill] ?? 1) < lvl : false;
                    return (
                      <span key={skill} className={`level-chip${missing ? ' missing' : ''}`} style={{ marginRight: '0.3rem' }}>
                        {SKILL_LABEL[skill]} {lvl}
                      </span>
                    );
                  })}
                </td>
                <td style={{ color: gpHeatColor(s.profitPerHour, gpNorm) }}>{fmt(s.profitPerHour)} gp</td>
                <td style={{ color: heatColor(xpNorm) }}>{fmt(xpN)}</td>
                {xpSkills.map(sk => {
                  const xp = skillXp(s, sk);
                  return (
                    <td key={sk} className={xp === 0 ? 'muted' : undefined}>
                      {xp === 0 ? '–' : fmt(xp)}
                    </td>
                  );
                })}
                <td>{fmt(costPerHour(s))} gp</td>
                <td>{fmt(s.sellPrice)} gp</td>
                <td className="muted">{fmt(s.volume)}</td>
              </tr>
              {expandable && isOpen && (
                <tr>
                  <td colSpan={colCount} style={{ whiteSpace: 'normal' }}>
                    {expandable.renderDetail(s)}
                  </td>
                </tr>
              )}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}
