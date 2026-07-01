import { useEffect, useState } from "react";
import { BarSource } from "../lib/prices";

interface Props {
  level: number;
  onLevel: (l: number) => void;
  enabledSources: Set<BarSource>;
  onToggleSource: (s: BarSource) => void;
  onRefresh: () => void;
  refreshing: boolean;
  showNonPareto: boolean;
  onToggleNonPareto: () => void;
  showLowVolume: boolean;
  onToggleLowVolume: () => void;
  autoRefresh: boolean;
  onToggleAutoRefresh: () => void;
  autoRefreshSecondsLeft: number | null;
}

const SOURCES: { key: BarSource; label: string }[] = [
  { key: "buy", label: "Buy bars" },
  { key: "smelt", label: "Smelt bars" },
  { key: "mine", label: "Mine + smelt" },
];

export default function Controls({
  level,
  onLevel,
  enabledSources,
  onToggleSource,
  onRefresh,
  refreshing,
  showNonPareto,
  onToggleNonPareto,
  showLowVolume,
  onToggleLowVolume,
  autoRefresh,
  onToggleAutoRefresh,
  autoRefreshSecondsLeft,
}: Props) {
  const [levelText, setLevelText] = useState(String(level));

  useEffect(() => {
    setLevelText(String(level));
  }, [level]);

  return (
    <div className="controls">
      <div className="control-group">
        <span className="control-label">Smithing level</span>
        <div className="level-inputs">
          <input
            className="level-slider"
            type="range"
            min={1}
            max={99}
            value={level}
            onChange={(e) => onLevel(Number(e.target.value))}
          />
          <input
            className="level-number"
            type="number"
            value={levelText}
            onChange={(e) => {
              const text = e.target.value;
              setLevelText(text);
              if (text === "") return;
              const v = Number(text);
              if (!isNaN(v) && v !== 0) onLevel(v);
            }}
          />
        </div>
      </div>

      <div className="control-group">
        <span className="control-label">Bar source</span>
        <div className="checkbox-group">
          {SOURCES.map(({ key, label }) => (
            <label key={key} className={`checkbox-label ${key}`}>
              <input type="checkbox" checked={enabledSources.has(key)} onChange={() => onToggleSource(key)} />
              {label}
            </label>
          ))}
        </div>
      </div>

      <div className="control-group">
        <span className="control-label">Options</span>
        <div className="checkbox-group">
          <label className="checkbox-label">
            <input type="checkbox" checked={showNonPareto} onChange={onToggleNonPareto} />
            Show non-Pareto
          </label>
          <label className="checkbox-label">
            <input type="checkbox" checked={showLowVolume} onChange={onToggleLowVolume} />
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
  );
}
