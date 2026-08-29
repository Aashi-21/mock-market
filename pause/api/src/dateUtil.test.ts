import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { addDaysIso, nextStreak } from "./dateUtil.js";

describe("date helpers", () => {
  it("adds days across month boundaries", () => {
    assert.equal(addDaysIso("2026-08-31", 1), "2026-09-01");
    assert.equal(addDaysIso("2026-08-29", -1), "2026-08-28");
  });
});

describe("streaks", () => {
  it("starts at 1 on a first play", () => {
    assert.deepEqual(nextStreak(null, "2026-08-29", 0), {
      streak: 1,
      alreadyPlayedToday: false,
    });
  });

  it("increments after yesterday", () => {
    assert.deepEqual(nextStreak("2026-08-28", "2026-08-29", 4), {
      streak: 5,
      alreadyPlayedToday: false,
    });
  });

  it("blocks a second play the same day", () => {
    assert.deepEqual(nextStreak("2026-08-29", "2026-08-29", 5), {
      streak: 5,
      alreadyPlayedToday: true,
    });
  });

  it("resets after a gap", () => {
    assert.deepEqual(nextStreak("2026-08-26", "2026-08-29", 12), {
      streak: 1,
      alreadyPlayedToday: false,
    });
  });
});
