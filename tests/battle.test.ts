import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BATTLE } from "@/config/game";
import { applyResult, eloAfterVote, expectedScore, favouredSide, isWin, percentages, type ChestState } from "@/lib/game/battle";

const fresh = (day = "2026-12-11"): ChestState => ({ chestWins: 0, chestsAvailable: 0, chestsToday: 0, chestsDay: day });

describe("favouredSide", () => {
  it("uses Elo until the duel has enough votes", () => {
    expect(favouredSide({ votesA: 15, votesB: 4, eloA: 1100, eloB: 1300 })).toEqual({ side: "b", by: "elo" });
  });

  it("switches to the crowd majority at exactly minVotesForCrowd votes", () => {
    const n = BATTLE.minVotesForCrowd;
    expect(favouredSide({ votesA: n - 1, votesB: 0, eloA: 1000, eloB: 1500 }).by).toBe("elo");
    expect(favouredSide({ votesA: n, votesB: 0, eloA: 1000, eloB: 1500 })).toEqual({ side: "a", by: "crowd" });
  });

  it("falls back to Elo on a crowd tie", () => {
    expect(favouredSide({ votesA: 15, votesB: 15, eloA: 1250, eloB: 1200 })).toEqual({ side: "a", by: "elo" });
  });

  it("lets either answer win when nothing separates them", () => {
    const f = favouredSide({ votesA: 1, votesB: 1, eloA: 1200, eloB: 1200 });
    expect(f.side).toBeNull();
    expect(isWin("a", f.side)).toBe(true);
    expect(isWin("b", f.side)).toBe(true);
  });

  it("a vote wins only when it matches the favoured side", () => {
    expect(isWin("a", "a")).toBe(true);
    expect(isWin("b", "a")).toBe(false);
  });
});

describe("Elo", () => {
  it("is 0.5 between equals and symmetric", () => {
    expect(expectedScore(1200, 1200)).toBe(0.5);
    expect(expectedScore(1400, 1200) + expectedScore(1200, 1400)).toBeCloseTo(1);
  });

  it("moves K/2 between equals and conserves the total", () => {
    const r = eloAfterVote(1200, 1200, "a");
    expect(r).toEqual({ a: 1200 + BATTLE.eloK / 2, b: 1200 - BATTLE.eloK / 2 });
    const u = eloAfterVote(1000, 1600, "a");
    expect(u.a + u.b).toBe(2600);
    expect(u.a - 1000).toBeGreaterThan(BATTLE.eloK / 2); // an upset moves more
  });
});

describe("chest earning", () => {
  it(`earns a chest every ${BATTLE.winsPerChest} wins`, () => {
    let s = fresh();
    const earned: boolean[] = [];
    for (let i = 0; i < BATTLE.winsPerChest * 2; i++) {
      const r = applyResult(s, true, "2026-12-11");
      s = r.state;
      earned.push(r.earned);
    }
    expect(earned.filter(Boolean)).toHaveLength(2);
    expect(earned[BATTLE.winsPerChest - 1]).toBe(true);
    expect(s.chestsAvailable).toBe(2);
    expect(s.chestWins).toBe(0);
  });

  it("losses give no points and no progress, never negative", () => {
    const r = applyResult({ ...fresh(), chestWins: 2 }, false, "2026-12-11");
    expect(r.points).toBe(0);
    expect(r.state.chestWins).toBe(2);
    expect(applyResult(fresh(), true, "2026-12-11").points).toBe(BATTLE.pointsPerWin);
  });

  it(`caps at ${BATTLE.maxChestsPerDay} chests per day, but wins still score`, () => {
    let s = fresh();
    for (let i = 0; i < 100; i++) s = applyResult(s, true, "2026-12-11").state;
    expect(s.chestsToday).toBe(BATTLE.maxChestsPerDay);
    expect(s.chestsAvailable).toBe(BATTLE.maxChestsPerDay);
    expect(applyResult(s, true, "2026-12-11").points).toBe(BATTLE.pointsPerWin);
    expect(applyResult(s, true, "2026-12-11").earned).toBe(false);
  });

  it("resets the daily cap on a new UTC day and keeps unopened chests", () => {
    let s: ChestState = { ...fresh(), chestsToday: BATTLE.maxChestsPerDay, chestsAvailable: 5 };
    for (let i = 0; i < BATTLE.winsPerChest; i++) s = applyResult(s, true, "2026-12-12").state;
    expect(s.chestsToday).toBe(1);
    expect(s.chestsAvailable).toBe(6);
  });
});

describe("percentages", () => {
  it("adds up to 100 and handles no votes", () => {
    expect(percentages(0, 0)).toEqual({ a: 50, b: 50 });
    const p = percentages(1, 2);
    expect(p.a + p.b).toBe(100);
  });
});

describe("database function matches config/game.ts", () => {
  const sql = readFileSync("supabase/migrations/0007_battles.sql", "utf8");
  it.each([
    ["min_votes_for_crowd", BATTLE.minVotesForCrowd],
    ["wins_per_chest", BATTLE.winsPerChest],
    ["max_chests_per_day", BATTLE.maxChestsPerDay],
    ["points_per_win", BATTLE.pointsPerWin],
    ["max_votes_per_minute", BATTLE.maxVotesPerMinute],
    ["elo_k", BATTLE.eloK],
  ])("%s = %i", (name, value) => {
    expect(sql).toMatch(new RegExp(`${name} = ${value}\\b`));
  });

  it("uses those numbers in the function body", () => {
    expect(sql).toContain(`>= ${BATTLE.minVotesForCrowd} and d.votes_a <> d.votes_b`);
    expect(sql).toContain(`recent >= ${BATTLE.maxVotesPerMinute}`);
    expect(sql).toContain(`prof.chests_today < ${BATTLE.maxChestsPerDay}`);
    expect(sql).toContain(`prof.chest_wins >= ${BATTLE.winsPerChest}`);
    expect(sql).toContain(`then ${BATTLE.pointsPerWin} else 0`);
    expect(sql).toContain(`round(${BATTLE.eloK} *`);
  });

  it("never reads premium status", () => {
    expect(sql.toLowerCase()).not.toMatch(/subscription|premium_|is_premium/);
  });
});
