import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, getPlayerId, type TodayResponse } from "../api";
import { Meters } from "../components/Meters";

export default function TodayPage() {
  const [data, setData] = useState<TodayResponse | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    const id = getPlayerId();
    api
      .today(id ?? undefined)
      .then(setData)
      .catch((e: Error) => setErr(e.message));
  }, []);

  if (err) return <p className="err">{err}</p>;
  if (!data?.player) return <p className="note">Loading…</p>;

  const { player, scenario, completed, date } = data;

  return (
    <main>
      <div className="kicker">
        <span>{date}</span>
        <span>Pause index {player.pauseIndex}</span>
      </div>
      <h1 className="brand">PAUSE</h1>
      <div className="streak">
        <b>{player.streak}</b>
        <div>
          <div>day streak</div>
          <small>best {player.bestStreak} · {player.plays} plays</small>
        </div>
      </div>
      <Meters stats={player.stats} />
      <p className="lede" style={{ marginTop: 4 }}>
        Today’s situation is already in motion. You get one move.
      </p>
      <div className="card">
        <div className="feed-meta">
          <span>{scenario.channelLabel}</span>
          <span>{scenario.theme}</span>
        </div>
        <h2 className="feed-title" style={{ fontSize: 22 }}>
          {scenario.headline}
        </h2>
        {completed ? (
          <Link className="btn" to="/outcome">
            See your move
          </Link>
        ) : (
          <Link className="btn" to="/play">
            Play the minute
          </Link>
        )}
      </div>
    </main>
  );
}
