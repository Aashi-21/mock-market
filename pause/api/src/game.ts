import type { ActionId, Effects, Player, PlayRecord, Scenario } from "./types.js";
import { ACTION_IDS } from "./types.js";
import { nextStreak } from "./dateUtil.js";

export const STAT_FLOOR = 5;
export const STAT_CEILING = 95;
export const STAT_START = 50;

export function clampStat(n: number): number {
  return Math.min(STAT_CEILING, Math.max(STAT_FLOOR, Math.round(n)));
}

export function applyEffects(stats: Effects, delta: Effects): Effects {
  return {
    speed: clampStat(stats.speed + delta.speed),
    influence: clampStat(stats.influence + delta.influence),
    trust: clampStat(stats.trust + delta.trust),
  };
}

export function emptyActionCounts(): Record<ActionId, number> {
  return { share: 0, check_source: 0, compare: 0, wait: 0 };
}

export function newPlayer(id: string, displayName: string, nowIso: string): Player {
  return {
    id,
    displayName: displayName.trim().slice(0, 32),
    createdAt: nowIso,
    lastPlayedDate: null,
    streak: 0,
    bestStreak: 0,
    stats: { speed: STAT_START, influence: STAT_START, trust: STAT_START },
    plays: 0,
    actionCounts: emptyActionCounts(),
  };
}

export function resolvePlay(input: {
  player: Player;
  scenario: Scenario;
  actionId: ActionId;
  today: string;
  nowIso: string;
  elapsedMs: number;
  playId: string;
}): { player: Player; play: PlayRecord } {
  const action = input.scenario.actions.find((a) => a.id === input.actionId);
  if (!action) {
    throw new Error(`Unknown action ${input.actionId}`);
  }

  const { streak, alreadyPlayedToday } = nextStreak(
    input.player.lastPlayedDate,
    input.today,
    input.player.streak,
  );
  if (alreadyPlayedToday) {
    throw new Error("ALREADY_PLAYED_TODAY");
  }

  const statsAfter = applyEffects(input.player.stats, action.effects);
  const actionCounts = { ...input.player.actionCounts };
  actionCounts[input.actionId] += 1;
  const nextBest = Math.max(input.player.bestStreak, streak);

  const player: Player = {
    ...input.player,
    lastPlayedDate: input.today,
    streak,
    bestStreak: nextBest,
    stats: statsAfter,
    plays: input.player.plays + 1,
    actionCounts,
  };

  const play: PlayRecord = {
    id: input.playId,
    playerId: input.player.id,
    scenarioId: input.scenario.id,
    actionId: input.actionId,
    date: input.today,
    elapsedMs: Math.max(0, Math.round(input.elapsedMs)),
    createdAt: input.nowIso,
    effects: action.effects,
    statsAfter,
    aftermath: action.aftermath,
    laterReveal: input.scenario.laterReveal,
    debrief: input.scenario.debrief,
    skillFocus: input.scenario.skillFocus,
    techniques: input.scenario.techniques,
    sharingIsReasonable: input.scenario.sharingIsReasonable,
    timeSensitiveVerified: input.scenario.timeSensitiveVerified,
  };

  return { player, play };
}

export function evidenceSeekingRate(counts: Record<ActionId, number>): number {
  const total = ACTION_IDS.reduce((sum, id) => sum + counts[id], 0);
  if (total === 0) return 0;
  const seek = counts.check_source + counts.compare + counts.wait;
  return seek / total;
}

export function pauseIndex(player: Player): number {
  const seek = evidenceSeekingRate(player.actionCounts);
  return Math.round(
    player.stats.trust * 0.42 +
      seek * 38 +
      Math.min(player.streak, 21) * 1.8 +
      Math.min(player.plays, 40) * 0.35 +
      (100 - Math.abs(player.stats.speed - 48)) * 0.08,
  );
}

export function actionMix(counts: Record<ActionId, number>): Record<ActionId, number> {
  const total = ACTION_IDS.reduce((sum, id) => sum + counts[id], 0) || 1;
  return {
    share: counts.share / total,
    check_source: counts.check_source / total,
    compare: counts.compare / total,
    wait: counts.wait / total,
  };
}
