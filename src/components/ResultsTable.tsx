import { Skill } from "../engine/model";
import { QueryResult, StrategyRow } from "../engine/query";
import StrategiesTable from "./StrategiesTable";

interface Props {
  query: QueryResult;
  nameToIcon: Map<string, string>;
  showNonPareto: boolean;
  selectedSkills: Skill[];
  itemDisplayName: Map<string, string>;
}

export default function ResultsTable({ query, nameToIcon, showNonPareto, selectedSkills, itemDisplayName }: Props) {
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
        />
      </div>
    </details>
  );
}
