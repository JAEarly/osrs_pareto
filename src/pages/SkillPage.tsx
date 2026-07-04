import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ALL_RECIPES } from '../data';
import { EvaluatedStrategy, SKILL_COLOR, SKILL_LABEL, Skill } from '../engine/model';
import { usePrices } from '../state/PriceContext';
import { iconUrl } from '../lib/prices';
import { fmt } from '../lib/format';
import { gpHeatColor } from '../lib/color';

export default function SkillPage() {
  const { skill } = useParams<{ skill: Skill }>();
  const { nameToIcon, evaluated, loading, error } = usePrices();

  const recipes = useMemo(
    () =>
      ALL_RECIPES.filter(r => r.skill === skill).sort(
        (a, b) => (a.levels[skill!] ?? 1) - (b.levels[skill!] ?? 1),
      ),
    [skill],
  );

  // Most profitable strategy per root recipe; its xp/hr in this skill is
  // shown alongside.
  const bestByRecipe = useMemo(() => {
    const best = new Map<string, EvaluatedStrategy>();
    for (const s of evaluated) {
      if (s.root.recipe.skill !== skill) continue;
      const current = best.get(s.root.recipe.id);
      if (!current || s.profitPerHour > current.profitPerHour) best.set(s.root.recipe.id, s);
    }
    return best;
  }, [evaluated, skill]);

  if (!skill || !(skill in SKILL_LABEL)) {
    return <div className="status error">Unknown skill.</div>;
  }
  if (loading) return <div className="status">Loading GE prices…</div>;
  if (error) return <div className="status error">{error}</div>;

  const profits = [...bestByRecipe.values()].map(s => s.profitPerHour);
  const minProfit = Math.min(...profits);
  const maxProfit = Math.max(...profits);
  const pRange = maxProfit - minProfit || 1;

  return (
    <>
      <div className="item-detail-header">
        <div className="item-detail-title">
          <h2 style={{ color: SKILL_COLOR[skill] }}>{SKILL_LABEL[skill]}</h2>
        </div>
        <div className="item-detail-meta">
          <span>{recipes.length} recipes · best route per recipe at current prices</span>
          <Link className="wiki-link" to="/">← back to summary</Link>
        </div>
      </div>

      <div className="table-panel" style={{ overflowX: 'auto' }}>
        <table className="results-table">
          <thead>
            <tr>
              <th>Lvl</th>
              <th>Action</th>
              <th>Makes</th>
              <th>XP/action</th>
              <th>Ticks</th>
              <th>Best profit/hr</th>
              <th>XP/hr</th>
            </tr>
          </thead>
          <tbody>
            {recipes.map(recipe => {
              const out = recipe.outputs[0];
              const best = bestByRecipe.get(recipe.id);
              const xpHere = recipe.xp[skill] ?? 0;
              const gpNorm = best ? (best.profitPerHour - minProfit) / pRange : 0;
              return (
                <tr key={recipe.id}>
                  <td className="muted">{recipe.levels[skill] ?? 1}</td>
                  <td>{recipe.name}</td>
                  <td className="item-cell">
                    {nameToIcon.has(out.item) && (
                      <img
                        src={iconUrl(nameToIcon.get(out.item)!)}
                        alt=""
                        width={20}
                        height={20}
                        className="item-icon"
                      />
                    )}
                    <Link className="wiki-link" to={`/item/${encodeURIComponent(out.item)}`}>
                      {out.item}
                    </Link>
                    {out.qty > 1 ? ` x${out.qty}` : ''}
                  </td>
                  <td>{fmt(xpHere)}</td>
                  <td className="muted">{recipe.ticks}</td>
                  <td style={best ? { color: gpHeatColor(best.profitPerHour, gpNorm) } : undefined}>
                    {best ? `${fmt(best.profitPerHour)} gp` : '—'}
                  </td>
                  <td>{best ? fmt(best.xpPerHour[skill] ?? 0) : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
