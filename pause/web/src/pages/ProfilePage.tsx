import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, clearPlayerId, getPlayerId, type Player, type PlayRecord } from "../api";
import { Meters } from "../components/Meters";

export default function ProfilePage() {
  const nav = useNavigate();
  const [player, setPlayer] = useState<Player | null>(null);
  const [history, setHistory] = useState<PlayRecord[]>([]);
  const [monthly, setMonthly] = useState<{
    plays: number;
    avgElapsedMs: number;
    shareWhenUnverified: number;
    shareWhenVerifiedWarning: number;
  } | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    const id = getPlayerId();
    if (!id) return;
    api
      .profile(id)
      .then((p) => {
        setPlayer(p.player);
        setHistory(p.history);
        setMonthly(p.monthly);
      })
      .catch((e: Error) => setErr(e.message));
  }, []);

  if (err) return <p className="err">{err}</p>;
  if (!player || !monthly) return <p className="note">Loading profile…</p>;

  const mix = player.actionMix;

  return (
    <main>
      <div className="kicker">
        <span>{player.displayName}</span>
        <button
          type="button"
          className="btn ghost"
          style={{ width: "auto", padding: "4px 10px" }}
          onClick={() => {
            clearPlayerId();
            nav("/join", { replace: true });
          }}
        >
          Switch
        </button>
      </div>
      <h1 className="brand" style={{ fontSize: 24, letterSpacing: "0.12em" }}>
        Your month
      </h1>
      <Meters stats={player.stats} />
      <div className="card">
        <p>
          Pause index <b>{player.pauseIndex}</b>
        </p>
        <p className="note">
          {monthly.plays} plays in this log · typical decision{" "}
          {Math.round(monthly.avgElapsedMs / 1000)}s
        </p>
        <p className="note">
          Unverified shares: {monthly.shareWhenUnverified}. Cited official warnings you amplified:{" "}
          {monthly.shareWhenVerifiedWarning}.
        </p>
      </div>
      <h2>How you move</h2>
      <div className="mix">
        {Object.entries(mix).map(([k, v]) => (
          <div className="mix-row" key={k}>
            <span>{k.replace("_", " ")}</span>
            <div className="track">
              <i style={{ width: `${Math.round(v * 100)}%` }} />
            </div>
            <span>{Math.round(v * 100)}%</span>
          </div>
        ))}
      </div>
      <h2>Recent</h2>
      <div className="card">
        {history.length === 0 && <p className="note">No plays yet.</p>}
        {history.map((h) => (
          <div className="board-row" key={h.id}>
            <span className="rank">·</span>
            <div>
              <b>{h.actionId.replace("_", " ")}</b>
              <div className="note" style={{ margin: 0 }}>
                {h.date} · {h.skillFocus.slice(0, 64)}
              </div>
            </div>
            <span>{h.statsAfter.trust} tr</span>
          </div>
        ))}
      </div>
    </main>
  );
}
