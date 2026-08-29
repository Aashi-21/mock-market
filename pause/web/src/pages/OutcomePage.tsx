import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, getPlayerId, type PlayRecord } from "../api";
import { Meters, fmtDelta } from "../components/Meters";

const LAST_PLAY = "pause.lastPlay";

export default function OutcomePage() {
  const [play, setPlay] = useState<PlayRecord | null>(null);
  const [err, setErr] = useState("");
  const [stats, setStats] = useState(play?.statsAfter);

  useEffect(() => {
    const cached = sessionStorage.getItem(LAST_PLAY);
    if (cached) {
      const parsed = JSON.parse(cached) as PlayRecord;
      setPlay(parsed);
      setStats(parsed.statsAfter);
      return;
    }
    const id = getPlayerId();
    api
      .today(id ?? undefined)
      .then((t) => {
        if (t.play) {
          setPlay(t.play);
          setStats(t.play.statsAfter);
        } else setErr("Play today’s card first.");
      })
      .catch((e: Error) => setErr(e.message));
  }, []);

  if (err) return <p className="err">{err}</p>;
  if (!play || !stats) return <p className="note">Loading aftermath…</p>;

  return (
    <main>
      <div className="kicker">
        <span>Aftermath</span>
        <span>{play.date}</span>
      </div>
      <h1 className="brand" style={{ letterSpacing: "0.12em", fontSize: 24 }}>
        You {play.actionId.replace("_", " ")}
      </h1>
      <Meters stats={stats} />
      <p className="note" style={{ marginTop: 0 }}>
        {fmtDelta(play.effects.speed)} speed · {fmtDelta(play.effects.influence)} influence ·{" "}
        {fmtDelta(play.effects.trust)} trust
      </p>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>What moved</h2>
        <p className="feed-body">{play.aftermath}</p>
        <div className="later">
          <strong>Later that day.</strong>
          <p className="feed-body" style={{ margin: "6px 0 0" }}>
            {play.laterReveal}
          </p>
        </div>
      </div>
      <h2>The habit, not the verdict</h2>
      <p className="lede">{play.debrief}</p>
      <p className="note">{play.skillFocus}</p>
      <div className="chip-row">
        {play.techniques.map((t) => (
          <span className="chip" key={t}>
            {t}
          </span>
        ))}
      </div>
      <Link className="btn" to="/" style={{ marginTop: 18, textAlign: "center", textDecoration: "none" }}>
        Back to today
      </Link>
    </main>
  );
}
