import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { PlayRecord, Player, Scenario, StoreState } from "./types.js";
import { seedState } from "./seed.js";

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../local-db");
const file = path.join(dir, "state.json");

function empty(): StoreState {
  return { players: [], plays: [], generated: [] };
}

export function loadState(): StoreState {
  mkdirSync(dir, { recursive: true });
  try {
    const raw = JSON.parse(readFileSync(file, "utf8")) as StoreState;
    if (!raw.players || !raw.plays) return seedAndSave();
    if (raw.players.length === 0) return seedAndSave();
    raw.generated = raw.generated ?? [];
    return raw;
  } catch {
    return seedAndSave();
  }
}

function seedAndSave(): StoreState {
  const state = seedState();
  saveState(state);
  return state;
}

export function saveState(state: StoreState): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, JSON.stringify(state, null, 2));
}

export function getPlayer(state: StoreState, id: string): Player | undefined {
  return state.players.find((p) => p.id === id);
}

export function upsertPlayer(state: StoreState, player: Player): void {
  const idx = state.players.findIndex((p) => p.id === player.id);
  if (idx === -1) state.players.push(player);
  else state.players[idx] = player;
}

export function addPlay(state: StoreState, play: PlayRecord): void {
  state.plays.push(play);
}

export function playsFor(state: StoreState, playerId: string): PlayRecord[] {
  return state.plays
    .filter((p) => p.playerId === playerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function playForDate(
  state: StoreState,
  playerId: string,
  date: string,
): PlayRecord | undefined {
  return state.plays.find((p) => p.playerId === playerId && p.date === date);
}

export function addGenerated(state: StoreState, scenario: Scenario): void {
  state.generated = [scenario, ...state.generated.filter((s) => s.id !== scenario.id)].slice(
    0,
    40,
  );
}
