export type ActionId = "share" | "check_source" | "compare" | "wait";

export interface Effects {
  speed: number;
  influence: number;
  trust: number;
}

export interface ActionOption {
  id: ActionId;
  label: string;
  hint: string;
  effects: Effects;
  aftermath: string;
}

export interface Scenario {
  id: string;
  locale: string;
  theme: string;
  channel: string;
  channelLabel: string;
  timeLabel: string;
  headline: string;
  body: string;
  attribution: string;
  uncertainty: "low" | "medium" | "high";
  emotionalHook: string;
  techniques: string[];
  skillFocus: string;
  debrief: string;
  laterReveal: string;
  sharingIsReasonable: boolean;
  timeSensitiveVerified: boolean;
  actions: ActionOption[];
}

export interface Player {
  id: string;
  displayName: string;
  createdAt: string;
  lastPlayedDate: string | null;
  streak: number;
  bestStreak: number;
  stats: Effects;
  plays: number;
  actionCounts: Record<ActionId, number>;
  pauseIndex: number;
  evidenceSeekingRate: number;
  actionMix: Record<ActionId, number>;
}

export interface PlayRecord {
  id: string;
  playerId: string;
  scenarioId: string;
  actionId: ActionId;
  date: string;
  elapsedMs: number;
  createdAt: string;
  effects: Effects;
  statsAfter: Effects;
  aftermath: string;
  laterReveal: string;
  debrief: string;
  skillFocus: string;
  techniques: string[];
  sharingIsReasonable: boolean;
  timeSensitiveVerified: boolean;
}

export interface TodayResponse {
  date: string;
  timezone: string;
  scenario: Scenario;
  completed: boolean;
  play: PlayRecord | null;
  player: Player | null;
}

const PLAYER_KEY = "pause.playerId";

export function getPlayerId(): string | null {
  return localStorage.getItem(PLAYER_KEY);
}

export function setPlayerId(id: string): void {
  localStorage.setItem(PLAYER_KEY, id);
}

export function clearPlayerId(): void {
  localStorage.removeItem(PLAYER_KEY);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || res.statusText);
  }
  return data;
}

export const api = {
  join: (displayName: string) =>
    request<Player>("/api/players", {
      method: "POST",
      body: JSON.stringify({ displayName }),
    }),
  me: (id: string) => request<Player>(`/api/players/${id}`),
  today: (playerId?: string) =>
    request<TodayResponse>(`/api/today${playerId ? `?playerId=${playerId}` : ""}`),
  play: (body: { playerId: string; scenarioId: string; actionId: ActionId; elapsedMs: number }) =>
    request<{ play: PlayRecord; player: Player; scenario: Scenario }>("/api/play", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  board: () =>
    request<{ rows: (Player & { rank: number })[] }>("/api/leaderboard"),
  profile: (id: string) =>
    request<{
      player: Player;
      history: PlayRecord[];
      monthly: {
        plays: number;
        avgElapsedMs: number;
        shareWhenUnverified: number;
        shareWhenVerifiedWarning: number;
      };
    }>(`/api/players/${id}/profile`),
  analytics: () =>
    request<{
      players: number;
      plays: number;
      actionShare: Record<ActionId, number>;
      avgTrust: number;
      avgStreak: number;
    }>("/api/analytics/summary"),
  generate: (theme?: string) =>
    request<{ scenario: Scenario; note: string }>("/api/agents/generate", {
      method: "POST",
      body: JSON.stringify({ theme }),
    }),
  health: () => request<{ gemini: boolean }>("/api/health"),
};
