import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  applyEffects,
  evidenceSeekingRate,
  newPlayer,
  pauseIndex,
  resolvePlay,
  STAT_START,
} from "./game.js";
import type { Scenario } from "./types.js";

const scenario: Scenario = {
  id: "test-sc",
  locale: "en-IN",
  theme: "test",
  channel: "news",
  channelLabel: "test",
  timeLabel: "now",
  headline: "h",
  body: "b",
  attribution: "a",
  uncertainty: "high",
  emotionalHook: "x",
  techniques: ["t"],
  skillFocus: "s",
  debrief: "d",
  laterReveal: "l",
  sharingIsReasonable: false,
  timeSensitiveVerified: false,
  actions: [
    {
      id: "share",
      label: "Share",
      hint: "",
      effects: { speed: 10, influence: 10, trust: -10 },
      aftermath: "fast",
    },
    {
      id: "check_source",
      label: "Check",
      hint: "",
      effects: { speed: -10, influence: 0, trust: 10 },
      aftermath: "slow",
    },
    {
      id: "compare",
      label: "Compare",
      hint: "",
      effects: { speed: -5, influence: 5, trust: 5 },
      aftermath: "ctx",
    },
    {
      id: "wait",
      label: "Wait",
      hint: "",
      effects: { speed: -12, influence: -5, trust: 6 },
      aftermath: "hold",
    },
  ],
};

describe("stats", () => {
  it("clamps after large swings", () => {
    const out = applyEffects(
      { speed: 90, influence: 8, trust: 50 },
      { speed: 20, influence: -20, trust: 0 },
    );
    assert.equal(out.speed, 95);
    assert.equal(out.influence, 5);
  });
});

describe("resolvePlay", () => {
  it("applies check_source and opens a streak", () => {
    const player = newPlayer("p1", "Aayu", "2026-08-29T00:00:00.000Z");
    const { player: next, play } = resolvePlay({
      player,
      scenario,
      actionId: "check_source",
      today: "2026-08-29",
      nowIso: "2026-08-29T04:00:00.000Z",
      elapsedMs: 18000,
      playId: "play-1",
    });
    assert.equal(next.streak, 1);
    assert.equal(next.plays, 1);
    assert.equal(next.actionCounts.check_source, 1);
    assert.equal(next.stats.trust, STAT_START + 10);
    assert.equal(play.aftermath, "slow");
  });

  it("rejects a second daily play", () => {
    const player = newPlayer("p1", "Aayu", "2026-08-29T00:00:00.000Z");
    const first = resolvePlay({
      player,
      scenario,
      actionId: "wait",
      today: "2026-08-29",
      nowIso: "2026-08-29T04:00:00.000Z",
      elapsedMs: 1000,
      playId: "play-1",
    });
    assert.throws(
      () =>
        resolvePlay({
          player: first.player,
          scenario,
          actionId: "share",
          today: "2026-08-29",
          nowIso: "2026-08-29T05:00:00.000Z",
          elapsedMs: 1000,
          playId: "play-2",
        }),
      /ALREADY_PLAYED_TODAY/,
    );
  });
});

describe("pause index", () => {
  it("rewards evidence-seeking over empty profiles", () => {
    const seeker = newPlayer("a", "Seeker", "t");
    seeker.plays = 10;
    seeker.streak = 7;
    seeker.stats.trust = 70;
    seeker.actionCounts = {
      share: 1,
      check_source: 4,
      compare: 3,
      wait: 2,
    };
    const sprinter = newPlayer("b", "Sprint", "t");
    sprinter.plays = 10;
    sprinter.streak = 7;
    sprinter.stats.trust = 40;
    sprinter.actionCounts = {
      share: 9,
      check_source: 1,
      compare: 0,
      wait: 0,
    };
    assert.ok(pauseIndex(seeker) > pauseIndex(sprinter));
    assert.ok(evidenceSeekingRate(seeker.actionCounts) > 0.7);
  });
});
