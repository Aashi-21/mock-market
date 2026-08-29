import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, setPlayerId } from "../api";

export default function JoinPage() {
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const player = await api.join(name);
      setPlayerId(player.id);
      nav("/", { replace: true });
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Could not join");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <div className="kicker">
        <span>Patchamomma 2026</span>
        <span>MIL game</span>
      </div>
      <h1 className="brand">PAUSE</h1>
      <p className="lede">
        One minute a day. A situation arrives. You decide whether to share, check the source,
        compare, or wait. Speed, influence and trust all move — and slow is not always right.
      </p>
      <form onSubmit={onSubmit} className="card">
        <label htmlFor="name">Display name</label>
        <input
          id="name"
          className="field"
          autoComplete="nickname"
          placeholder="e.g. Aayushi"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        {err && <p className="err">{err}</p>}
        <button className="btn" type="submit" disabled={busy || name.trim().length < 2}>
          {busy ? "Entering…" : "Enter today’s feed"}
        </button>
      </form>
      <p className="note">
        This is a game about information habits, not a quiz that tells you what to believe.
      </p>
    </main>
  );
}
