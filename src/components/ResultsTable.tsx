import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ROUTE_COLOR, SKILL_LABEL, Skill } from "../engine/model";
import { QueryResult, StrategyRow } from "../engine/query";
import { Objective } from "../state/useQueryState";
import { iconUrl } from "../lib/prices";
import { fmt } from "../lib/format";
import { heatColor, gpHeatColor } from "../lib/color";

interface Props {
  query: QueryResult;
  nameToIcon: Map<string, string>;
  showNonPareto: boolean;
  selectedSkills: Skill[];
  objective: Objective;
}

type SortKey = "name" | "route" | "profit" | "xp" | "cost" | "sellPrice" | "volume" | `xp:${Skill}`;

interface Row {
  strategy: StrategyRow;
  onFront: boolean;
  xpNorm: number;
  gpNorm: number;
}

export default function ResultsTable({ query, nameToIcon, showNonPareto, selectedSkills, objective }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("xp");
  const [sortAsc, setSortAsc] = useState(false);

  // Objective drives the default ranking
  useEffect(() => {
    setSortKey(objective === "gp" ? "profit" : "xp");
    setSortAsc(false);
  }, [objective]);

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
  const skillXp = (s: StrategyRow, skill: Skill) => s.xpPerHour[skill] ?? 0;

  const sorted = [...rows]
    .sort((ra, rb) => {
      const a = ra.strategy;
      const b = rb.strategy;
      let cmp = 0;
      if (sortKey === "name") cmp = a.targetItem.localeCompare(b.targetItem);
      else if (sortKey === "route") cmp = a.routeLabel.localeCompare(b.routeLabel);
      else if (sortKey === "profit") cmp = a.profitPerHour - b.profitPerHour || a.xpSel - b.xpSel;
      else if (sortKey === "xp") cmp = a.xpSel - b.xpSel || a.profitPerHour - b.profitPerHour;
      else if (sortKey === "cost") cmp = costPerHour(a) - costPerHour(b);
      else if (sortKey === "sellPrice") cmp = a.sellPrice - b.sellPrice;
      else if (sortKey === "volume") cmp = a.volume - b.volume;
      else if (sortKey.startsWith("xp:")) {
        const skill = sortKey.slice(3) as Skill;
        cmp = skillXp(a, skill) - skillXp(b, skill);
      }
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

  const perSkillCols: [SortKey, string][] =
    selectedSkills.length > 1
      ? selectedSkills.map((s) => [`xp:${s}` as SortKey, `${SKILL_LABEL[s]} xp/hr`])
      : [];

  const mainCols: [SortKey, string][] = [
    ["name", "Item"],
    ["route", "Route"],
    ["profit", "Profit/hr"],
    ["xp", selectedSkills.length > 1 ? "Total XP/hr" : "XP/hr"],
    ...perSkillCols,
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
                    <Link className="wiki-link" to={`/item/${encodeURIComponent(s.targetItem)}`}>
                      {s.targetItem}
                    </Link>
                  </td>
                  <td>
                    <span className="badge" style={{ background: `${routeColor}26`, color: routeColor }}>
                      {s.routeLabel}
                    </span>
                  </td>
                  <td style={{ color: gpHeatColor(s.profitPerHour, gpNorm) }}>{fmt(s.profitPerHour)} gp</td>
                  <td style={{ color: heatColor(xpNorm) }}>{fmt(s.xpSel)}</td>
                  {perSkillCols.map(([key]) => {
                    const skill = (key as string).slice(3) as Skill;
                    const xp = skillXp(s, skill);
                    return (
                      <td key={key} className={xp === 0 ? "muted" : undefined}>
                        {xp === 0 ? "–" : fmt(xp)}
                      </td>
                    );
                  })}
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
