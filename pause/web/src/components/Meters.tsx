import type { Effects } from "../api";

export function Meters({ stats }: { stats: Effects }) {
  return (
    <div className="meters">
      <div className="meter speed">
        <span>Speed</span>
        <strong>{stats.speed}</strong>
        <div className="bar">
          <i style={{ width: `${stats.speed}%`, background: "var(--speed)" }} />
        </div>
      </div>
      <div className="meter influence">
        <span>Influence</span>
        <strong>{stats.influence}</strong>
        <div className="bar">
          <i style={{ width: `${stats.influence}%`, background: "var(--influence)" }} />
        </div>
      </div>
      <div className="meter trust">
        <span>Trust</span>
        <strong>{stats.trust}</strong>
        <div className="bar">
          <i style={{ width: `${stats.trust}%`, background: "var(--trust)" }} />
        </div>
      </div>
    </div>
  );
}

export function fmtDelta(n: number): string {
  if (n > 0) return `+${n}`;
  return String(n);
}
