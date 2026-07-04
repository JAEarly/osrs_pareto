import { useState } from "react";
import {
  ALL_ROUTES,
  ALL_SKILLS,
  ROUTE_COLOR,
  RouteLabel,
  SKILL_COLOR,
  SKILL_LABEL,
  Skill,
} from "../engine/model";
import { Objective, OBJECTIVE_LABEL, QueryState } from "../state/useQueryState";
import { fetchPlayerLevels } from "../lib/hiscores";

interface Props {
  query: QueryState;
  levels: Record<Skill, number>;
  onLevel: (skill: Skill, level: number) => void;
  onSetAllLevels: (levels: Partial<Record<Skill, number>>) => void;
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

const OBJECTIVES: Objective[] = ["xp", "balanced", "gp"];

export default function QueryControls({
  query,
  levels,
  onLevel,
  onSetAllLevels,
  onRefresh,
  refreshing,
  autoRefresh,
  onToggleAutoRefresh,
  autoRefreshSecondsLeft,
}: Props) {
  return (
    <div className="query-controls">
      <details className="levels-panel">
        <summary className="control-label">
          Your levels{" "}
          <span className="levels-summary">
            {ALL_SKILLS.filter((s) => levels[s] < 99)
              .map((s) => `${SKILL_LABEL[s]} ${levels[s]}`)
              .join(", ") || "all 99"}
          </span>
        </summary>
        <UsernameLookup onSetAllLevels={onSetAllLevels} />
        <div className="levels-grid">
          {ALL_SKILLS.map((skill) => (
            <label key={skill} className="level-cell">
              <span style={{ color: SKILL_COLOR[skill] }}>{SKILL_LABEL[skill]}</span>
              <input
                type="number"
                min={1}
                max={99}
                value={levels[skill]}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (!isNaN(v) && e.target.value !== "") onLevel(skill, v);
                }}
              />
            </label>
          ))}
        </div>
      </details>

      <div className="controls">
        <div className="control-group">
          <span className="control-label">Count XP towards</span>
          <div className="checkbox-group">
            {ALL_SKILLS.map((skill) => (
              <label key={skill} className="checkbox-label" style={{ color: SKILL_COLOR[skill] }}>
                <input
                  type="checkbox"
                  checked={query.selectedSkills.has(skill)}
                  onChange={() => query.toggleSkill(skill)}
                />
                {SKILL_LABEL[skill]}
              </label>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">Objective</span>
          <div className="checkbox-group">
            {OBJECTIVES.map((o) => (
              <label key={o} className="checkbox-label">
                <input
                  type="radio"
                  name="objective"
                  checked={query.objective === o}
                  onChange={() => query.setObjective(o)}
                />
                {OBJECTIVE_LABEL[o]}
              </label>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">Routes</span>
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
        </div>

        <div className="control-group">
          <span className="control-label">Options</span>
          <div className="checkbox-group">
            <label className="checkbox-label">
              <input type="checkbox" checked={query.showNonPareto} onChange={query.toggleNonPareto} />
              Show non-Pareto
            </label>
            <label className="checkbox-label">
              <input type="checkbox" checked={query.showLowVolume} onChange={query.toggleLowVolume} />
              Allow low-volume
            </label>
          </div>
        </div>

        <div className="control-group controls-rhs">
          <button type="button" className="refresh-btn" onClick={onRefresh} disabled={refreshing}>
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <div className="auto-refresh-row">
            <label className="checkbox-label">
              <input type="checkbox" checked={autoRefresh} onChange={onToggleAutoRefresh} />
              Auto
            </label>
            <span className="auto-refresh-countdown">
              {autoRefresh && autoRefreshSecondsLeft != null ? `${autoRefreshSecondsLeft}s` : ""}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
