import { useState } from "react";
import { Result } from "../lib/economics";
import { BarSource, iconUrl, itemWikiUrl, SOURCE_LABEL } from "../lib/prices";
import { fmt } from "../lib/format";
import { heatColor, gpHeatColor } from "../lib/color";

interface Props {
  perSource: Map<BarSource, { results: Result[]; front: Set<string> }>;
  nameToIcon: Map<string, string>;
  nameToId: Map<string, number>;
  showNonPareto: boolean;
}

type SortKey = "name" | "source" | "profit" | "xp" | "sellPrice" | "volume" | "barCount";

interface RawRow {
  name: string;
  source: BarSource;
  profit: number;
  xp: number;
  onFront: boolean;
  sellPrice: number;
  volume: number;
  barName: string;
  barCount: number;
}

interface Row extends RawRow {
  xpNorm: number;
  gpNorm: number;
}

export default function ResultsTable({ perSource, nameToIcon, nameToId, showNonPareto }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("profit");
  const [sortAsc, setSortAsc] = useState(false);

  // Collect raw rows first to compute normalization bounds
  const rawRows: RawRow[] = [];
  for (const [source, { results, front }] of perSource) {
    for (const r of results) {
      rawRows.push({
        name: r.name,
        source,
        profit: r.profit,
        xp: r.xp,
        onFront: front.has(r.name),
        sellPrice: r.sellPrice,
        volume: r.volume,
        barName: r.barName,
        barCount: r.barCount,
      });
    }
  }

  const minProfit = Math.min(...rawRows.map((r) => r.profit));
  const maxProfit = Math.max(...rawRows.map((r) => r.profit));
  const maxXp = Math.max(...rawRows.map((r) => r.xp));
  const pRange = maxProfit - minProfit || 1;

  const rows: Row[] = rawRows.map((r) => ({
    ...r,
    xpNorm: r.xp / (maxXp || 1),
    gpNorm: (r.profit - minProfit) / pRange,
  }));

  const sorted = [...rows]
    .sort((a, b) => {
      let cmp = 0;
      if (sortKey === "name") cmp = a.name.localeCompare(b.name);
      if (sortKey === "source") cmp = a.source.localeCompare(b.source);
      if (sortKey === "profit") cmp = a.profit - b.profit || a.xp - b.xp;
      if (sortKey === "xp") cmp = a.xp - b.xp || a.profit - b.profit;
      if (sortKey === "sellPrice") cmp = a.sellPrice - b.sellPrice;
      if (sortKey === "volume") cmp = a.volume - b.volume;
      if (sortKey === "barCount") cmp = a.barCount - b.barCount;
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
    ["source", "Mode"],
    ["barCount", "Requires"],
    ["profit", "Profit/hr"],
    ["xp", "XP/hr"],
    ["sellPrice", "Sell price"],
    ["volume", "Sells/5min"],
  ];

  return (
    <details className="table-panel">
      <summary className="table-header">View breakdown of {sorted.length} items</summary>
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
            {sorted.map((row, i) => (
              <tr key={i}>
                <td className="item-cell">
                  {nameToIcon.has(row.name) && (
                    <img src={iconUrl(nameToIcon.get(row.name)!)} alt="" width={20} height={20} className="item-icon" />
                  )}
                  {nameToId.has(row.name) ? (
                    <a className="wiki-link" href={itemWikiUrl(nameToId.get(row.name)!)} target="_blank" rel="noreferrer">
                      {row.name}
                    </a>
                  ) : (
                    row.name
                  )}
                </td>
                <td>
                  <span className={`badge ${row.source}`}>{SOURCE_LABEL[row.source]}</span>
                </td>
                <td className="item-cell">
                  {nameToIcon.has(row.barName) && (
                    <img
                      src={iconUrl(nameToIcon.get(row.barName)!)}
                      alt=""
                      width={20}
                      height={20}
                      className="item-icon"
                    />
                  )}
                  x{row.barCount}
                </td>
                <td style={{ color: gpHeatColor(row.profit, row.gpNorm) }}>{fmt(row.profit)} gp</td>
                <td style={{ color: heatColor(row.xpNorm) }}>{fmt(row.xp)}</td>
                <td>{fmt(row.sellPrice)} gp</td>
                <td className="muted">{fmt(row.volume)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
