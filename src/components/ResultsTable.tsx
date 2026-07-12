import { Skill } from "../engine/model";
import { QueryResult, StrategyRow } from "../engine/query";
import { PriceInfo } from "../lib/prices";
import StrategiesTable from "./StrategiesTable";
import StrategyCard from "./StrategyCard";

interface Props {
  query: QueryResult;
  nameToIcon: Map<string, string>;
  nameToId: Map<string, number>;
  latest: Map<number, PriceInfo>;
  showNonPareto: boolean;
  selectedSkills: Skill[];
  itemDisplayName: Map<string, string>;
  recipeNumber: Map<string, number>;
  userLevels: Record<Skill, number>;
  isAvailable: (s: StrategyRow) => boolean;
}

export default function ResultsTable({
  query,
  nameToIcon,
  nameToId,
  latest,
  showNonPareto,
  selectedSkills,
  itemDisplayName,
  recipeNumber,
  userLevels,
  isAvailable,
}: Props) {
  const { rows: strategies, front } = query;
  const shown = strategies.filter(row => showNonPareto || front.has(row.key));
  const xpSkills = selectedSkills.length > 1 ? selectedSkills : [];

  return (
    <details className="table-panel">
      <summary className="table-header">View breakdown of {shown.length} strategies</summary>
      <div style={{ overflowX: "auto" }}>
        <StrategiesTable
          rows={shown}
          xpTotal={s => (s as StrategyRow).xpSel}
          xpSkills={xpSkills}
          nameToIcon={nameToIcon}
          itemColumn={{ displayName: s => itemDisplayName.get(s.key) ?? s.targetItem }}
          defaultSortKey="xp"
          expandable={{
            recipeNumber,
            userLevels,
            renderDetail: s => (
              <StrategyCard
                strategy={s}
                nameToIcon={nameToIcon}
                nameToId={nameToId}
                latest={latest}
                userLevels={userLevels}
                locked={!isAvailable(s as StrategyRow)}
              />
            ),
          }}
        />
      </div>
    </details>
  );
}
