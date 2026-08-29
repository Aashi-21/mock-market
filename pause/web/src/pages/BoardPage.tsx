import { FormEvent, useEffect, useState } from "react";
import { api, getPlayerId, type Player } from "../api";

export default function BoardPage() {
  const me = getPlayerId();
  const [rows, setRows] = useState<(Player & { rank: number })[]>([]);
  const [analytics, setAnalytics] = useState<{
    players: number;
    plays: number;
    avgTrust: number;
    actionShare: Record<string, number>;
  } | null>(null);
  const [gemini, setGemini] = useState(false);
  const [theme, setTheme] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  function refresh() {
    api.board().then((b) => setRows(b.rows));
    api.analytics().then(setAnalytics);
    api.health().then((h) => setGemini(h.gemini));
  }

  useEffect(() => {
    refresh();
  }, []);

  async function onGenerate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setNote("");
    try {
      const out = await api.generate(theme || undefined);
      setNote(`${out.note} New card: ${out.scenario.headline}`);
      refresh();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Generate failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <div className="kicker">
        <span>Community</span>
        <span>Pause index</span>
      </div>
      <h1 className="brand" style={{ fontSize: 24, letterSpacing: "0.12em" }}>
        Board
      </h1>
      <p className="lede">
        Rank is a mix of trust, evidence-seeking, and streak — not who was fastest to share.
      </p>
      <div className="card">
        {rows.map((r) => (
          <div className={`board-row${r.id === me ? " you-row" : ""}`} key={r.id}>
            <span className="rank">{r.rank}</span>
            <div>
              <b>{r.displayName}</b>
              <div className="note" style={{ margin: 0 }}>
                streak {r.streak} · seek {Math.round(r.evidenceSeekingRate * 100)}%
              </div>
            </div>
            <strong>{r.pauseIndex}</strong>
          </div>
        ))}
      </div>

      {analytics && (
        <>
          <h2>Room pulse</h2>
          <p className="note">
            {analytics.players} players · {analytics.plays} recorded plays · avg trust{" "}
            {analytics.avgTrust.toFixed(0)}
          </p>
          <div className="mix">
            {Object.entries(analytics.actionShare).map(([k, v]) => (
              <div className="mix-row" key={k}>
                <span>{k.replace("_", " ")}</span>
                <div className="track">
                  <i style={{ width: `${Math.round(v * 100)}%` }} />
                </div>
                <span>{Math.round(v * 100)}%</span>
              </div>
            ))}
          </div>
        </>
      )}

      <h2>Studio</h2>
      <p className="note">
        Gemini writes new situations. A safety pass blocks disallowed content. The model is not asked
        who is right.
      </p>
      <form className="card" onSubmit={onGenerate}>
        <input
          className="field"
          placeholder="Optional theme — e.g. recycled flood photo"
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
        />
        <button className="btn" type="submit" disabled={busy || !gemini}>
          {busy ? "Agents running…" : gemini ? "Generate a scenario" : "Needs GEMINI_API_KEY"}
        </button>
        {err && <p className="err">{err}</p>}
        {note && <p className="note">{note}</p>}
      </form>
    </main>
  );
}
