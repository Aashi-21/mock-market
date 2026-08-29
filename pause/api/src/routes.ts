import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { generateScenario } from "./agents.js";
import { allScenarios, dailyScenario, scenarioById } from "./catalog.js";
import { dateInZone } from "./dateUtil.js";
import {
  actionMix,
  evidenceSeekingRate,
  newPlayer,
  pauseIndex,
  resolvePlay,
} from "./game.js";
import {
  addGenerated,
  addPlay,
  getPlayer,
  loadState,
  playForDate,
  playsFor,
  saveState,
  upsertPlayer,
} from "./store.js";
import { ACTION_IDS, type ActionId } from "./types.js";

const tz = () => process.env.PAUSE_TZ || "Asia/Kolkata";
const geminiKey = () => process.env.GEMINI_API_KEY?.trim() || "";
const geminiModel = () => process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";

function publicPlayer(player: ReturnType<typeof newPlayer>) {
  return {
    ...player,
    pauseIndex: pauseIndex(player),
    evidenceSeekingRate: evidenceSeekingRate(player.actionCounts),
    actionMix: actionMix(player.actionCounts),
  };
}

export function createRouter(): Router {
  const router = Router();

  router.get("/health", (_req, res) => {
    res.json({
      ok: true,
      service: "pause",
      gemini: Boolean(geminiKey()),
      timezone: tz(),
    });
  });

  router.post("/players", (req, res) => {
    const body = z.object({ displayName: z.string().trim().min(2).max(32) }).parse(req.body);
    const state = loadState();
    const player = newPlayer(randomUUID(), body.displayName, new Date().toISOString());
    upsertPlayer(state, player);
    saveState(state);
    res.status(201).json(publicPlayer(player));
  });

  router.get("/players/:id", (req, res) => {
    const state = loadState();
    const player = getPlayer(state, String(req.params.id));
    if (!player) {
      res.status(404).json({ error: "Player not found" });
      return;
    }
    res.json(publicPlayer(player));
  });

  router.get("/today", (req, res) => {
    const playerId = String(req.query.playerId || "");
    const state = loadState();
    const today = dateInZone(new Date(), tz());
    const scenario = dailyScenario(today, state.generated);
    const player = playerId ? getPlayer(state, playerId) : undefined;
    const existing = player ? playForDate(state, player.id, today) : undefined;
    res.json({
      date: today,
      timezone: tz(),
      scenario,
      completed: Boolean(existing),
      play: existing ?? null,
      player: player ? publicPlayer(player) : null,
    });
  });

  router.post("/play", (req, res) => {
    const body = z
      .object({
        playerId: z.string().min(4),
        scenarioId: z.string().min(2),
        actionId: z.enum(["share", "check_source", "compare", "wait"]),
        elapsedMs: z.number().int().nonnegative().max(120000).optional(),
      })
      .parse(req.body);

    const state = loadState();
    const player = getPlayer(state, body.playerId);
    if (!player) {
      res.status(404).json({ error: "Player not found" });
      return;
    }
    const today = dateInZone(new Date(), tz());
    const daily = dailyScenario(today, state.generated);
    if (body.scenarioId !== daily.id) {
      res.status(409).json({ error: "That is not today's scenario" });
      return;
    }
    const scenario = scenarioById(body.scenarioId, state.generated);
    if (!scenario) {
      res.status(404).json({ error: "Scenario not found" });
      return;
    }

    try {
      const result = resolvePlay({
        player,
        scenario,
        actionId: body.actionId as ActionId,
        today,
        nowIso: new Date().toISOString(),
        elapsedMs: body.elapsedMs ?? 0,
        playId: randomUUID(),
      });
      upsertPlayer(state, result.player);
      addPlay(state, result.play);
      saveState(state);
      res.status(201).json({
        play: result.play,
        player: publicPlayer(result.player),
        scenario,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Play failed";
      if (message === "ALREADY_PLAYED_TODAY") {
        res.status(409).json({ error: "Already played today", play: playForDate(state, player.id, today) });
        return;
      }
      res.status(400).json({ error: message });
    }
  });

  router.get("/leaderboard", (req, res) => {
    const state = loadState();
    const limit = Math.min(50, Number(req.query.limit) || 20);
    const rows = [...state.players]
      .map((p) => publicPlayer(p))
      .sort((a, b) => b.pauseIndex - a.pauseIndex || b.streak - a.streak)
      .slice(0, limit)
      .map((p, i) => ({ rank: i + 1, ...p }));
    res.json({ timezone: tz(), date: dateInZone(new Date(), tz()), rows });
  });

  router.get("/players/:id/profile", (req, res) => {
    const state = loadState();
    const player = getPlayer(state, String(req.params.id));
    if (!player) {
      res.status(404).json({ error: "Player not found" });
      return;
    }
    const history = playsFor(state, player.id).slice(0, 31);
    res.json({
      player: publicPlayer(player),
      history,
      monthly: {
        plays: history.length,
        avgElapsedMs:
          history.reduce((s, p) => s + p.elapsedMs, 0) / Math.max(1, history.length),
        shareWhenUnverified: history.filter(
          (p) => p.actionId === "share" && !p.sharingIsReasonable,
        ).length,
        shareWhenVerifiedWarning: history.filter(
          (p) => p.actionId === "share" && p.timeSensitiveVerified,
        ).length,
      },
    });
  });

  router.get("/archive", (_req, res) => {
    const state = loadState();
    res.json({
      scenarios: allScenarios(state.generated).map((s) => ({
        id: s.id,
        headline: s.headline,
        theme: s.theme,
        channel: s.channel,
        locale: s.locale,
        generated: s.id.startsWith("gen-"),
      })),
    });
  });

  router.post("/agents/generate", async (req, res) => {
    const key = geminiKey();
    if (!key) {
      res.status(501).json({
        error: "Set GEMINI_API_KEY from Google AI Studio to generate live scenarios.",
      });
      return;
    }
    const body = z
      .object({
        theme: z.string().max(120).optional(),
        locale: z.string().max(12).optional(),
      })
      .parse(req.body ?? {});
    try {
      const scenario = await generateScenario({
        apiKey: key,
        model: geminiModel(),
        theme: body.theme,
        locale: body.locale,
      });
      const state = loadState();
      addGenerated(state, scenario);
      saveState(state);
      res.status(201).json({
        scenario,
        agents: ["curator", "writer", "safety"],
        note: "AI writes situations and mechanics. It is not a truth oracle.",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Generation failed";
      res.status(400).json({ error: message });
    }
  });

  router.get("/analytics/summary", (_req, res) => {
    const state = loadState();
    const totals = { share: 0, check_source: 0, compare: 0, wait: 0 };
    for (const p of state.players) {
      for (const id of ACTION_IDS) totals[id] += p.actionCounts[id];
    }
    const n = ACTION_IDS.reduce((s, id) => s + totals[id], 0) || 1;
    res.json({
      players: state.players.length,
      plays: state.plays.length,
      actionShare: Object.fromEntries(ACTION_IDS.map((id) => [id, totals[id] / n])),
      avgTrust:
        state.players.reduce((s, p) => s + p.stats.trust, 0) /
        Math.max(1, state.players.length),
      avgStreak:
        state.players.reduce((s, p) => s + p.streak, 0) / Math.max(1, state.players.length),
      warehouse: {
        dataset: "pause_mil",
        tables: ["players", "plays", "scenarios"],
        queries: "/data/bigquery/queries.sql",
      },
    });
  });

  return router;
}
