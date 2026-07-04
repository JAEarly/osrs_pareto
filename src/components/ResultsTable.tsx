import { useState } from "react";
import { ROUTE_COLOR } from "../engine/model";
import { QueryResult, StrategyRow } from "../engine/query";
import { iconUrl, itemWikiUrl } from "../lib/prices";
import { fmt } from "../lib/format";
import { heatColor, gpHeatColor } from "../lib/color";

interface Props {
  query: QueryResult;
  nameToIcon: Map<string, string>;
  nameToId: Map<string, number>;
  showNonPareto: boolean;
}

type SortKey = "name" | "route" | "profit" | "xp" | "cost" | "sellPrice" | "volume";

interface Row {
  strategy: StrategyRow;
  onFront: boolean;
  xpNorm: number;
  gpNorm: number;
}

export default function ResultsTable({ query, nameToIcon, nameToId, showNonPareto }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("profit");
  const [sortAsc, setSortAsc] = useState(false);

  const { rows: strategies, front } = query;
  const minProfit = Math.min(...strategies.map((r) => r.profitPerHour));
  const maxProfit = Math.max(...strategies.map((r) => r.profitPerHour));
  const maxXp = Math.max(...strategies.map((r) => r.xpSel));
  const pRange = maxProfit - minProfit || 1;

  const rows: Row[] = strategies.map((s) => ({
    strategy: s,
    onFront: front.has(s.key),
    xpNorm: s.xpSel / (maxXp || 1),
    gpNorm: (s.profitPerHour - minProfit) / pRange,
  }));

  const costPerHour = (s: StrategyRow) => s.cycleCost * (s.cycleTicks > 0 ? 6000 / s.cycleTicks : 0);

  const sorted = [...rows]
    .sort((ra, rb) => {
      const a = ra.strategy;
      const b = rb.strategy;
      let cmp = 0;
      if (sortKey === "name") cmp = a.targetItem.localeCompare(b.targetItem);
      if (sortKey === "route") cmp = a.routeLabel.localeCompare(b.routeLabel);
      if (sortKey === "profit") cmp = a.profitPerHour - b.profitPerHour || a.xpSel - b.xpSel;
      if (sortKey === "xp") cmp = a.xpSel - b.xpSel || a.profitPerHour - b.profitPerHour;
      if (sortKey === "cost") cmp = costPerHour(a) - costPerHour(b);
      if (sortKey === "sellPrice") cmp = a.sellPrice - b.sellPrice;
      if (sortKey === "volume") cmp = a.volume - b.volume;
      return sortAsc ? cmp : -cmp;
    })
    .filter((row) => showNonPareto || row.onFront);

  function handleSort(key: SortKey) {
    if (key === sortKey) setSortAsc((a) => !a);
    else {
      setSortKey(key);
      setSortAsc(false);
    }
  }

  function arrow(key: SortKey) {
    if (key !== sortKey) return "";
    return sortAsc ? " ↑" : " ↓";
  }

  const mainCols: [SortKey, string][] = [
    ["name", "Item"],
    ["route", "Route"],
    ["profit", "Profit/hr"],
    ["xp", "XP/hr"],
    ["cost", "Cost/hr"],
    ["sellPrice", "Sell price"],
    ["volume", "Sells/5min"],
  ];

  return (
    <details className="table-panel">
      <summary className="table-header">View breakdown of {sorted.length} strategies</summary>
      <div style={{ overflowX: "auto" }}>
        <table className="results-table">
          <thead>
            <tr>
              {mainCols.map(([key, label]) => (
                <th key={key} className={sortKey === key ? "sorted" : ""} onClick={() => handleSort(key)}>
                  {label}
                  {arrow(key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map(({ strategy: s, xpNorm, gpNorm }) => {
              const routeColor = ROUTE_COLOR[s.routeLabel];
              return (
                <tr key={s.key}>
                  <td className="item-cell">
                    {nameToIcon.has(s.targetItem) && (
                      <img
                        src={iconUrl(nameToIcon.get(s.targetItem)!)}
                        alt=""
                        width={20}
                        height={20}
                        className="item-icon"
                      />
                    )}
                    {nameToId.has(s.targetItem) ? (
                      <a
                        className="wiki-link"
                        href={itemWikiUrl(nameToId.get(s.targetItem)!)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {s.targetItem}
                      </a>
                    ) : (
                      s.targetItem
                    )}
                  </td>
                  <td>
                    <span className="badge" style={{ background: `${routeColor}26`, color: routeColor }}>
                      {s.routeLabel}
                    </span>
                  </td>
                  <td style={{ color: gpHeatColor(s.profitPerHour, gpNorm) }}>{fmt(s.profitPerHour)} gp</td>
                  <td style={{ color: heatColor(xpNorm) }}>{fmt(s.xpSel)}</td>
                  <td>{fmt(costPerHour(s))} gp</td>
                  <td>{fmt(s.sellPrice)} gp</td>
                  <td className="muted">{fmt(s.volume)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}
