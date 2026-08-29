import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, getPlayerId, type ActionId, type Scenario } from "../api";
import { FeedCard } from "../components/FeedCard";
import { fmtDelta } from "../components/Meters";

const LAST_PLAY = "pause.lastPlay";

export default function PlayPage() {
  const nav = useNavigate();
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [err, setErr] = useState("");
  const [seconds, setSeconds] = useState(60);
  const started = useRef(Date.now());
  const busy = useRef(false);

  useEffect(() => {
    const id = getPlayerId();
    api
      .today(id ?? undefined)
      .then((t) => {
        if (t.completed && t.play) {
          sessionStorage.setItem(LAST_PLAY, JSON.stringify(t.play));
          nav("/outcome", { replace: true });
          return;
        }
        setScenario(t.scenario);
        started.current = Date.now();
      })
      .catch((e: Error) => setErr(e.message));
  }, [nav]);

  useEffect(() => {
    const t = window.setInterval(() => {
      setSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, []);

  async function choose(actionId: ActionId) {
    if (!scenario || busy.current) return;
    const playerId = getPlayerId();
    if (!playerId) return;
    busy.current = true;
    try {
      const result = await api.play({
        playerId,
        scenarioId: scenario.id,
        actionId,
        elapsedMs: Date.now() - started.current,
      });
      sessionStorage.setItem(LAST_PLAY, JSON.stringify(result.play));
      nav("/outcome", { replace: true });
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Move failed");
      busy.current = false;
    }
  }

  if (err) {
    return (
      <main>
        <p className="err">{err}</p>
        <button className="btn ghost" type="button" onClick={() => nav("/")}>
          Back
        </button>
      </main>
    );
  }
  if (!scenario) return <p className="note">Loading the feed…</p>;

  return (
    <main>
      <div className="kicker">
        <button className="btn ghost" type="button" style={{ width: "auto", padding: "6px 10px" }} onClick={() => nav("/")}>
          Close
        </button>
        <span className="timer">{seconds}s</span>
      </div>
      <p className="lede">What do you do next? The clock is a feeling, not a fail state.</p>
      <FeedCard scenario={scenario} />
      <div className="actions">
        {scenario.actions.map((a) => (
          <button className="action" type="button" key={a.id} onClick={() => choose(a.id)}>
            <b>{a.label}</b>
            <em>{a.hint}</em>
            <div className="deltas">
              Sp {fmtDelta(a.effects.speed)} · Inf {fmtDelta(a.effects.influence)} · Tr{" "}
              {fmtDelta(a.effects.trust)}
            </div>
          </button>
        ))}
      </div>
    </main>
  );
}
