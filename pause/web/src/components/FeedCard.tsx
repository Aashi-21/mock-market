import type { Scenario } from "../api";

export function FeedCard({ scenario }: { scenario: Scenario }) {
  return (
    <article className="card">
      <div className="feed-meta">
        <span>{scenario.channelLabel}</span>
        <span>{scenario.timeLabel}</span>
      </div>
      <h2 className="feed-title">{scenario.headline}</h2>
      <p className="feed-body">{scenario.body}</p>
      <p className="note" style={{ marginTop: 0 }}>
        {scenario.attribution}
      </p>
      <div className="chip-row" style={{ marginTop: 12 }}>
        {scenario.techniques.map((t) => (
          <span className="chip" key={t}>
            {t}
          </span>
        ))}
        <span className="chip">uncertainty {scenario.uncertainty}</span>
      </div>
    </article>
  );
}
