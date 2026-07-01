import { Result } from "../lib/economics";
import { BarSource, iconUrl, itemWikiUrl, SOURCE_COLOR, SOURCE_LABEL } from "../lib/prices";
import { fmt } from "../lib/format";
import { heatColor, gpHeatColor } from "../lib/color";

interface Props {
  perSource: Map<BarSource, { results: Result[]; front: Set<string> }>;
  nameToIcon: Map<string, string>;
  nameToId: Map<string, number>;
}

interface Pick {
  label: string;
  result: Result;
}

export default function BestPicks({ perSource, nameToIcon, nameToId }: Props) {
  const all: Result[] = [];
  const front: Result[] = [];
  for (const { results, front: frontNames } of perSource.values()) {
    all.push(...results);
    for (const r of results) if (frontNames.has(r.name)) front.push(r);
  }
  if (all.length === 0 || front.length === 0) return null;

  const minProfit = Math.min(...all.map((r) => r.profit));
  const maxProfit = Math.max(...all.map((r) => r.profit));
  const maxXp = Math.max(...all.map((r) => r.xp));
  const pRange = maxProfit - minProfit || 1;

  const bestXp = front.reduce((a, b) => (b.xp !== a.xp ? (b.xp > a.xp ? b : a) : b.profit > a.profit ? b : a));
  const bestGp = front.reduce((a, b) => (b.profit !== a.profit ? (b.profit > a.profit ? b : a) : b.xp > a.xp ? b : a));
  const frontByXpDesc = [...front].sort((a, b) => b.xp - a.xp);
  const bestBalance = frontByXpDesc.find((r) => r.profit > 0) ?? bestGp;

  const picks: Pick[] = [
    { label: "Best XP", result: bestXp },
    { label: "Balanced", result: bestBalance },
    { label: "Best GP", result: bestGp },
  ];

  return (
    <div className="best-picks">
      {picks.map(({ label, result }) => {
        const iconHash = nameToIcon.get(result.name);
        const barIconHash = nameToIcon.get(result.barName);
        const itemId = nameToId.get(result.name);
        const xpNorm = result.xp / (maxXp || 1);
        const gpNorm = (result.profit - minProfit) / pRange;
        const sourceColor = SOURCE_COLOR[result.source];
        return (
          <div key={label} className="best-pick-card">
            <div className="best-pick-label">{label}</div>
            <span className="badge" style={{ background: `${sourceColor}26`, color: sourceColor }}>
              {SOURCE_LABEL[result.source]}
            </span>
            {iconHash && (
              <img src={iconUrl(iconHash)} alt={result.name} width={32} height={32} className="best-pick-icon" />
            )}
            <div className="best-pick-name">
              {itemId != null ? (
                <a className="wiki-link" href={itemWikiUrl(itemId)} target="_blank" rel="noreferrer">
                  {result.name}
                </a>
              ) : (
                result.name
              )}
              {result.outputQty > 1 ? ` x${result.outputQty}` : ""}
            </div>
            <div className="best-pick-stats">
              <span className="best-pick-stat" style={{ color: heatColor(xpNorm) }}>
                {fmt(result.xp)} xp/hr
              </span>
              <span className="best-pick-stat" style={{ color: gpHeatColor(result.profit, gpNorm) }}>
                {fmt(result.profit)} gp/hr
              </span>
            </div>
            <div className="best-pick-trade">
              {(result.source === "smelt" || result.source === "mine") &&
                result.oreCosts?.map((oc) => {
                  const oreIconHash = nameToIcon.get(oc.name);
                  const oreId = nameToId.get(oc.name);
                  const totalQty = oc.qty * result.barCount;
                  const oreLabel = oreId != null ? (
                    <a className="wiki-link" href={itemWikiUrl(oreId)} target="_blank" rel="noreferrer">
                      {oc.name}
                    </a>
                  ) : (
                    oc.name
                  );
                  return (
                    <div key={oc.name} className="best-pick-trade-line">
                      {oreIconHash && (
                        <img src={iconUrl(oreIconHash)} alt={oc.name} width={18} height={18} className="item-icon" />
                      )}
                      {result.source === "mine"
                        ? <>Mine {totalQty}x {oreLabel}</>
                        : <>Buy {totalQty}x {oreLabel} @ {fmt(oc.price)} gp{totalQty > 1 ? " each" : ""}</>}
                    </div>
                  );
                })}
              {result.source === "buy" && (
                <div className="best-pick-trade-line">
                  {barIconHash && (
                    <img src={iconUrl(barIconHash)} alt={result.barName} width={18} height={18} className="item-icon" />
                  )}
                  Buy {result.barCount}x{" "}
                  {nameToId.has(result.barName) ? (
                    <a className="wiki-link" href={itemWikiUrl(nameToId.get(result.barName)!)} target="_blank" rel="noreferrer">
                      {result.barName}
                    </a>
                  ) : (
                    result.barName
                  )}{" "}
                  @ {fmt(result.barUnitCost)} gp{result.barCount > 1 ? " each" : ""}
                </div>
              )}
              <div className="best-pick-trade-line">
                {iconHash && (
                  <img src={iconUrl(iconHash)} alt={result.name} width={18} height={18} className="item-icon" />
                )}
                {result.outputQty > 1
                  ? `Sell ${result.outputQty}x @ ${fmt(result.sellPrice)} gp each`
                  : `Sell @ ${fmt(result.sellPrice)} gp`}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
