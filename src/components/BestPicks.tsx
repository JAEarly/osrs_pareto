import { Link } from "react-router-dom";
import { ROUTE_COLOR } from "../engine/model";
import { gatherList, saleTaxPerItem, shoppingList } from "../engine/evaluate";
import { QueryResult, StrategyRow, bestPicks } from "../engine/query";
import { useEvalContext } from "../state/LevelsContext";
import { iconUrl, itemWikiUrl, PriceInfo } from "../lib/prices";
import { fmt } from "../lib/format";
import { heatColor, gpHeatColor } from "../lib/color";

interface Props {
  query: QueryResult;
  nameToIcon: Map<string, string>;
  nameToId: Map<string, number>;
  latest: Map<number, PriceInfo>;
  itemDisplayName: Map<string, string>;
}

function ItemLabel({ name, nameToId }: { name: string; nameToId: Map<string, number> }) {
  const id = nameToId.get(name);
  return id != null ? (
    <a className="wiki-link" href={itemWikiUrl(id)} target="_blank" rel="noreferrer">
      {name}
    </a>
  ) : (
    <>{name}</>
  );
}

function LineIcon({ name, nameToIcon }: { name: string; nameToIcon: Map<string, string> }) {
  const icon = nameToIcon.get(name);
  return icon ? <img src={iconUrl(icon)} alt={name} width={18} height={18} className="item-icon" /> : null;
}

const fmtQty = (qty: number) => (Number.isInteger(qty) ? String(qty) : qty.toFixed(1));

export default function BestPicks({ query, nameToIcon, nameToId, latest, itemDisplayName }: Props) {
  const evalCtx = useEvalContext();
  const picks = bestPicks(query);
  if (picks.length === 0) return null;

  const { rows } = query;
  const minProfit = Math.min(...rows.map((r) => r.profitPerHour));
  const maxProfit = Math.max(...rows.map((r) => r.profitPerHour));
  const maxXp = Math.max(...rows.map((r) => r.xpSel));
  const pRange = maxProfit - minProfit || 1;

  function TradeLines({ row }: { row: StrategyRow }) {
    const outQty =
      (row.root.recipe.outputs.find((o) => o.item === row.targetItem)?.qty ?? 1) *
      row.root.runs *
      row.actionSuccess;
    return (
      <div className="best-pick-trade">
        {shoppingList(row, nameToId, latest, evalCtx).map((line) => (
          <div key={line.item} className="best-pick-trade-line">
            <LineIcon name={line.item} nameToIcon={nameToIcon} />
            Buy {fmtQty(line.qty)}x <ItemLabel name={line.item} nameToId={nameToId} /> @ {fmt(line.unitPrice)} gp
            {line.qty > 1 ? " each" : ""}
          </div>
        ))}
        {gatherList(row, evalCtx).map((line) => (
          <div key={line.item} className="best-pick-trade-line">
            <LineIcon name={line.item} nameToIcon={nameToIcon} />
            Gather {fmtQty(line.qty)}x <ItemLabel name={line.item} nameToId={nameToId} />
          </div>
        ))}
        <div className="best-pick-trade-line">
          <LineIcon name={row.targetItem} nameToIcon={nameToIcon} />
          {outQty > 1
            ? `Sell ${fmtQty(outQty)}x @ ${fmt(row.sellPrice)} gp each`
            : `Sell @ ${fmt(row.sellPrice)} gp`}
          {saleTaxPerItem(row.sellPrice) > 0 ? " (−2% tax)" : ""}
        </div>
      </div>
    );
  }

  return (
    <div className="best-picks">
      {picks.map(({ label, row }) => {
        const iconHash = nameToIcon.get(row.targetItem);
        const xpNorm = row.xpSel / (maxXp || 1);
        const gpNorm = (row.profitPerHour - minProfit) / pRange;
        const routeColor = ROUTE_COLOR[row.routeLabel];
        return (
          <div key={label} className="best-pick-card">
            <div className="best-pick-label">{label}</div>
            <span className="badge" style={{ background: `${routeColor}26`, color: routeColor }}>
              {row.routeLabel}
            </span>
            {iconHash && (
              <img src={iconUrl(iconHash)} alt={row.targetItem} width={32} height={32} className="best-pick-icon" />
            )}
            <div className="best-pick-name">
              <Link className="wiki-link" to={`/item/${encodeURIComponent(row.targetItem)}`}>
                {itemDisplayName.get(row.key) ?? row.targetItem}
              </Link>
            </div>
            <div className="best-pick-stats">
              <span className="best-pick-stat" style={{ color: heatColor(xpNorm) }}>
                {fmt(row.xpSel)} xp/hr
              </span>
              <span className="best-pick-stat" style={{ color: gpHeatColor(row.profitPerHour, gpNorm) }}>
                {fmt(row.profitPerHour)} gp/hr
              </span>
            </div>
            <TradeLines row={row} />
          </div>
        );
      })}
    </div>
  );
}
