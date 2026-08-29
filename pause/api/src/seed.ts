import { randomUUID } from "node:crypto";
import { ACTION_IDS, type ActionId, type Player, type PlayRecord, type StoreState } from "./types.js";
import { emptyActionCounts, pauseIndex, STAT_START } from "./game.js";
import { addDaysIso } from "./dateUtil.js";

const NPCS: { name: string; mix: Record<ActionId, number>; streak: number; trustBias: number }[] =
  [
    { name: "Meera · Pune", mix: { share: 0.15, check_source: 0.4, compare: 0.3, wait: 0.15 }, streak: 9, trustBias: 12 },
    { name: "Kabir · Kochi", mix: { share: 0.55, check_source: 0.2, compare: 0.15, wait: 0.1 }, streak: 4, trustBias: -8 },
    { name: "Ananya · Delhi", mix: { share: 0.1, check_source: 0.35, compare: 0.4, wait: 0.15 }, streak: 14, trustBias: 16 },
    { name: "Zoya · Hyderabad", mix: { share: 0.25, check_source: 0.25, compare: 0.25, wait: 0.25 }, streak: 6, trustBias: 4 },
    { name: "Arjun · Jaipur", mix: { share: 0.7, check_source: 0.1, compare: 0.1, wait: 0.1 }, streak: 2, trustBias: -14 },
    { name: "Nimisha · Chennai", mix: { share: 0.2, check_source: 0.45, compare: 0.2, wait: 0.15 }, streak: 11, trustBias: 10 },
    { name: "Farhan · Lucknow", mix: { share: 0.35, check_source: 0.3, compare: 0.2, wait: 0.15 }, streak: 5, trustBias: 0 },
    { name: "Isha · Guwahati", mix: { share: 0.12, check_source: 0.28, compare: 0.35, wait: 0.25 }, streak: 8, trustBias: 9 },
  ];

function pickAction(mix: Record<ActionId, number>, n: number): ActionId {
  const t = (n * 17 + 3) % 100;
  let acc = 0;
  for (const id of ACTION_IDS) {
    acc += mix[id] * 100;
    if (t < acc) return id;
  }
  return "wait";
}

export function seedState(today = "2026-08-29"): StoreState {
  const players: Player[] = [];
  const plays: PlayRecord[] = [];

  NPCS.forEach((npc, i) => {
    const id = `npc-${i + 1}`;
    const playsCount = 8 + (i % 5);
    const counts = emptyActionCounts();
    let trust = STAT_START + npc.trustBias;
    let speed = STAT_START + Math.round((npc.mix.share - 0.3) * 30);
    let influence = STAT_START + Math.round(npc.mix.share * 20);
    for (let p = 0; p < playsCount; p++) {
      const action = pickAction(npc.mix, i * 13 + p);
      counts[action] += 1;
      if (action === "share") {
        speed += 2;
        influence += 2;
        trust -= 1;
      } else {
        speed -= 1;
        trust += 1;
      }
    }
    const last = addDaysIso(today, npc.streak >= 1 ? 0 : -3);
    const player: Player = {
      id,
      displayName: npc.name,
      createdAt: "2026-08-01T00:00:00.000Z",
      lastPlayedDate: last,
      streak: npc.streak,
      bestStreak: Math.max(npc.streak, 3 + i),
      stats: {
        speed: Math.min(95, Math.max(5, speed)),
        influence: Math.min(95, Math.max(5, influence)),
        trust: Math.min(95, Math.max(5, trust)),
      },
      plays: playsCount,
      actionCounts: counts,
    };
    players.push(player);
    plays.push({
      id: randomUUID(),
      playerId: id,
      scenarioId: "sc-whatsapp-turmeric",
      actionId: pickAction(npc.mix, 99),
      date: last,
      elapsedMs: 20000 + i * 800,
      createdAt: `${last}T08:00:00.000Z`,
      effects: { speed: 0, influence: 0, trust: 0 },
      statsAfter: player.stats,
      aftermath: "Community play (seed).",
      laterReveal: "",
      debrief: "",
      skillFocus: "",
      techniques: [],
      sharingIsReasonable: false,
      timeSensitiveVerified: false,
    });
  });

  players.sort((a, b) => pauseIndex(b) - pauseIndex(a));
  return { players, plays, generated: [] };
}
