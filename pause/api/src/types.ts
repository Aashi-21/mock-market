export const ACTION_IDS = ["share", "check_source", "compare", "wait"] as const;
export type ActionId = (typeof ACTION_IDS)[number];

export type Uncertainty = "low" | "medium" | "high";
export type Channel = "whatsapp" | "reel" | "news" | "group" | "x";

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
  channel: Channel;
  channelLabel: string;
  timeLabel: string;
  headline: string;
  body: string;
  attribution: string;
  uncertainty: Uncertainty;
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

export interface StoreState {
  players: Player[];
  plays: PlayRecord[];
  generated: Scenario[];
}
