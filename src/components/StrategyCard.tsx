import { EvaluatedStrategy, ROUTE_COLOR, SKILL_COLOR, SKILL_LABEL, Skill } from "../engine/model";
import { TICKS_PER_HOUR, shoppingList, stepList } from "../engine/evaluate";
import { useEvalContext } from "../state/LevelsContext";
import { iconUrl, itemWikiUrl, PriceInfo } from "../lib/prices";
import { fmt } from "../lib/format";

interface Props {
  strategy: EvaluatedStrategy;
  nameToIcon: Map<string, string>;
  nameToId: Map<string, number>;
  latest: Map<number, PriceInfo>;
  userLevels: Record<Skill, number>;
  locked: boolean;
}

const fmtQty = (qty: number) =>
  Number.isInteger(qty) ? String(qty) : qty.toFixed(qty < 1 ? 2 : 1);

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

export default function StrategyCard({ strategy, nameToIcon, nameToId, latest, userLevels, locked }: Props) {
  const evalCtx = useEvalContext();
  const routeColor = ROUTE_COLOR[strategy.routeLabel];
  const cyclesPerHour = TICKS_PER_HOUR / strategy.cycleTicks;
  const steps = stepList(strategy, evalCtx);
  const shopping = shoppingList(strategy, nameToId, latest, evalCtx);
  const feePerCycle = steps.reduce((sum, s) => sum + (s.recipe.fee ?? 0) * s.runs, 0);
  // Expected sellable output per cycle — the root action's burns/crushes are lost.
  const outQty =
    (strategy.root.recipe.outputs.find((o) => o.item === strategy.targetItem)?.qty ?? 1) *
    strategy.root.runs *
    strategy.actionSuccess;

  const xpEntries = Object.entries(strategy.xpPerHour) as [Skill, number][];
  const levelEntries = Object.entries(strategy.levelReqs) as [Skill, number][];

  return (
    <div className={`strategy-card${locked ? " locked" : ""}`}>
      <div className="strategy-card-header">
        <span className="badge" style={{ background: `${routeColor}26`, color: routeColor }}>
          {strategy.routeLabel}
        </span>
        <div className="strategy-levels">
          {levelEntries.map(([skill, lvl]) => {
            const missing = (userLevels[skill] ?? 1) < lvl;
            return (
              <span
                key={skill}
                className={`level-chip${missing ? " missing" : ""}`}
                style={missing ? undefined : { color: SKILL_COLOR[skill] }}
                title={missing ? `You need ${SKILL_LABEL[skill]} ${lvl}` : `${SKILL_LABEL[skill]} ${lvl} required`}
              >
                {SKILL_LABEL[skill]} {lvl}
              </span>
            );
          })}
        </div>
      </div>

      <div className="strategy-stats">
        <span className={`strategy-stat ${strategy.profitPerHour >= 0 ? "gp-pos" : "gp-neg"}`}>
          {fmt(strategy.profitPerHour)} gp/hr
        </span>
        {xpEntries.map(([skill, xp]) => (
          <span key={skill} className="strategy-stat" style={{ color: SKILL_COLOR[skill] }}>
            {fmt(xp)} {SKILL_LABEL[skill]} xp/hr
          </span>
        ))}
        <span className="strategy-stat muted">{fmt(cyclesPerHour)} cycles/hr</span>
      </div>

      {(shopping.length > 0 || feePerCycle > 0) && (
        <div className="strategy-section">
          <div className="strategy-section-title">Buy (per cycle · per hour)</div>
          {shopping.map((line) => (
            <div key={line.item} className="strategy-line">
              {nameToIcon.has(line.item) && (
                <img src={iconUrl(nameToIcon.get(line.item)!)} alt="" width={18} height={18} className="item-icon" />
              )}
              <span>
                {fmtQty(line.qty)}x · {fmt(line.qty * cyclesPerHour)}x{" "}
                <ItemLabel name={line.item} nameToId={nameToId} /> @ {fmt(line.unitPrice)} gp ={" "}
                {fmt(line.qty * line.unitPrice)} gp/cycle
              </span>
            </div>
          ))}
          {feePerCycle > 0 && (
            <div className="strategy-line">
              <span>NPC fees {fmt(feePerCycle)} gp/cycle</span>
            </div>
          )}
          <div className="strategy-line total">
            Total {fmt(strategy.cycleCost)} gp/cycle · {fmt(strategy.cycleCost * cyclesPerHour)} gp/hr
          </div>
        </div>
      )}

      <div className="strategy-section">
        <div className="strategy-section-title">Steps (per cycle)</div>
        <ol className="strategy-steps">
          {steps.map((step) => {
            const stepOut = step.recipe.outputs[0];
            return (
              <li key={step.recipe.id} className="strategy-line">
                {nameToIcon.has(stepOut.item) && (
                  <img src={iconUrl(nameToIcon.get(stepOut.item)!)} alt="" width={18} height={18} className="item-icon" />
                )}
                <span>
                  {step.recipe.name}
                  {step.runs !== 1 ? ` ×${fmtQty(step.runs)}` : ""}{" "}
                  <span className="muted">
                    (
                    {(Object.entries(step.recipe.xp) as [Skill, number][])
                      .map(([skill, xp]) => `${fmtQty(xp * step.runs * step.success)} ${SKILL_LABEL[skill]} xp`)
                      .join(", ")}
                    {step.success < 1 ? ` · ${Math.round(step.success * 100)}% success` : ""}
                    )
                  </span>
                </span>
              </li>
            );
          })}
          <li className="strategy-line">
            {nameToIcon.has(strategy.targetItem) && (
              <img
                src={iconUrl(nameToIcon.get(strategy.targetItem)!)}
                alt=""
                width={18}
                height={18}
                className="item-icon"
              />
            )}
            <span>
              Sell {fmtQty(outQty)}x <ItemLabel name={strategy.targetItem} nameToId={nameToId} /> @{" "}
              {fmt(strategy.sellPrice)} gp = {fmt(strategy.cycleRevenue)} gp/cycle after 2% GE tax
              {strategy.actionSuccess < 1 ? ` (expected — ${Math.round(strategy.actionSuccess * 100)}% success)` : ""}
            </span>
          </li>
        </ol>
      </div>
    </div>
  );
}
