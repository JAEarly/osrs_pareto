import { useState } from "react";
import { ALL_ROUTES, ALL_SKILLS, ROUTE_COLOR, RouteLabel, SKILL_ICON, SKILL_LABEL, Skill } from "../engine/model";
import { QueryState } from "../state/useQueryState";
import { useCookingGauntlets } from "../state/LevelsContext";
import { fetchPlayerLevels } from "../lib/hiscores";
import { iconUrl } from "../lib/prices";
import { QUEST_ITEMS } from "../data";

interface Props {
  query: QueryState;
  levels: Record<Skill, number>;
  onSetAllLevels: (levels: Partial<Record<Skill, number>>) => void;
  completedQuests: Set<string>;
  onToggleQuest: (quest: string) => void;
  onRefresh: () => void;
  refreshing: boolean;
  autoRefresh: boolean;
  onToggleAutoRefresh: () => void;
  autoRefreshSecondsLeft: number | null;
}

const USERNAME_KEY = "osrs-pareto:username";

function UsernameLookup({ onSetAllLevels }: { onSetAllLevels: Props["onSetAllLevels"] }) {
  const [username, setUsername] = useState(() => {
    try {
      return localStorage.getItem(USERNAME_KEY) ?? "";
    } catch {
      return "";
    }
  });
  const [status, setStatus] = useState<{ kind: "idle" | "loading" | "done" | "error"; message?: string }>({
    kind: "idle",
  });

  async function lookup() {
    if (!username.trim() || status.kind === "loading") return;
    setStatus({ kind: "loading" });
    try {
      const levels = await fetchPlayerLevels(username);
      onSetAllLevels(levels);
      try {
        localStorage.setItem(USERNAME_KEY, username.trim());
      } catch {
        // storage unavailable
      }
      setStatus({ kind: "done", message: "Levels loaded" });
    } catch (e) {
      setStatus({ kind: "error", message: e instanceof Error ? e.message : "Lookup failed" });
    }
  }

  return (
    <div className="lookup-row">
      <input
        type="text"
        placeholder="OSRS username"
        value={username}
        onChange={(e) => {
          setUsername(e.target.value);
          if (status.kind !== "idle") setStatus({ kind: "idle" });
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") lookup();
        }}
      />
      <button type="button" className="refresh-btn" onClick={lookup} disabled={status.kind === "loading"}>
        {status.kind === "loading" ? "Looking up…" : "Load my levels"}
      </button>
      {status.message && (
        <span className={`lookup-status${status.kind === "error" ? " error" : ""}`}>{status.message}</span>
      )}
    </div>
  );
}

export default function QueryControls({
  query,
  levels,
  onSetAllLevels,
  completedQuests,
  onToggleQuest,
  onRefresh,
  refreshing,
  autoRefresh,
  onToggleAutoRefresh,
  autoRefreshSecondsLeft,
}: Props) {
  const [gauntlets, toggleGauntlets] = useCookingGauntlets();
  return (
    <div className="query-controls">
      <div className="controls">
        <button type="button" className="refresh-btn refresh-btn-corner" onClick={onRefresh} disabled={refreshing}>
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
        <div className="control-group">
          <span className="control-label">My username is</span>
          <UsernameLookup onSetAllLevels={onSetAllLevels} />
        </div>

        <div className="control-group">
          <span className="control-label">I want to train</span>
          <div className="skill-icon-group">
            {ALL_SKILLS.map((skill) => {
              const selected = query.selectedSkills.has(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  className={`skill-icon-btn${selected ? " selected" : ""}`}
                  aria-pressed={selected}
                  onClick={() => query.toggleSkill(skill)}
                >
                  <img src={iconUrl(SKILL_ICON[skill])} alt="" width={60} height={60} />
                  <span className="skill-icon-label">{SKILL_LABEL[skill]}</span>
                  <span className="skill-icon-level">{levels[skill]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <details className="control-group quest-spoiler">
          <summary className="control-label">Gathering choices</summary>
          <div className="checkbox-group">
            {ALL_ROUTES.map((route: RouteLabel) => (
              <label key={route} className="checkbox-label" style={{ color: ROUTE_COLOR[route] }}>
                <input
                  type="checkbox"
                  checked={query.enabledRoutes.has(route)}
                  onChange={() => query.toggleRoute(route)}
                />
                {route}
              </label>
            ))}
          </div>
        </details>

        <details className="control-group quest-spoiler">
          <summary className="control-label">Items available</summary>
          <div className="checkbox-group checkbox-group-column">
            <label className="checkbox-label gauntlets-toggle">
              <input type="checkbox" checked={gauntlets} onChange={toggleGauntlets} />
              Cooking gauntlets (lowers burn levels for some foods)
            </label>
          </div>
        </details>

        <details className="control-group quest-spoiler">
          <summary className="control-label">Quests completed</summary>
          <div className="checkbox-group checkbox-group-column">
            {Object.entries(QUEST_ITEMS).map(([quest, items]) => (
              <label key={quest} className="checkbox-label" title={items.join(", ")}>
                <input type="checkbox" checked={completedQuests.has(quest)} onChange={() => onToggleQuest(quest)} />
                {quest} ({items.join(", ")})
              </label>
            ))}
          </div>
        </details>

        <details className="control-group quest-spoiler">
          <summary className="control-label">Options</summary>
          <div className="checkbox-group options-row">
            <label className="checkbox-label">
              <input type="checkbox" checked={query.showNonPareto} onChange={query.toggleNonPareto} />
              Show non-Pareto
            </label>
            <label className="checkbox-label">
              <input type="checkbox" checked={query.showLowVolume} onChange={query.toggleLowVolume} />
              Allow low-volume
            </label>
            <label className="checkbox-label">
              <input type="checkbox" checked={autoRefresh} onChange={onToggleAutoRefresh} />
              Auto-refresh
            </label>
            <span className="auto-refresh-countdown">
              {autoRefresh && autoRefreshSecondsLeft != null ? `${autoRefreshSecondsLeft}s` : ""}
            </span>
          </div>
        </details>
      </div>
    </div>
  );
}
