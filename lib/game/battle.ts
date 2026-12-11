import { BATTLE } from "@/config/game";

/**
 * Pure battle rules. The database function `cast_vote` (migration 0007) implements the
 * same rules in SQL; tests/battle.test.ts checks both agree on the constants.
 * Premium is deliberately not an input anywhere here.
 */

export type Side = "a" | "b";

/** Elo expected score of A against B. */
export function expectedScore(eloA: number, eloB: number): number {
  return 1 / (1 + 10 ** ((eloB - eloA) / 400));
}

/** New ratings after one vote, where the picked side counts as the winner of that match. */
export function eloAfterVote(eloA: number, eloB: number, pick: Side, k: number = BATTLE.eloK) {
  const ea = expectedScore(eloA, eloB);
  const sa = pick === "a" ? 1 : 0;
  const delta = Math.round(k * (sa - ea));
  return { a: eloA + delta, b: eloB - delta };
}

/**
 * Which side "the crowd" favours, judged on the votes cast BEFORE yours.
 * With fewer than minVotesForCrowd votes, or a tie, the higher Elo stands in.
 * Equal Elo with too few votes: either answer wins (null).
 */
export function favouredSide(
  d: { votesA: number; votesB: number; eloA: number; eloB: number },
  minVotes: number = BATTLE.minVotesForCrowd,
): { side: Side | null; by: "crowd" | "elo" } {
  const total = d.votesA + d.votesB;
  if (total >= minVotes && d.votesA !== d.votesB) return { side: d.votesA > d.votesB ? "a" : "b", by: "crowd" };
  if (d.eloA === d.eloB) return { side: null, by: "elo" };
  return { side: d.eloA > d.eloB ? "a" : "b", by: "elo" };
}

export function isWin(pick: Side, favoured: Side | null) {
  return favoured === null || favoured === pick;
}

export type ChestState = {
  chestWins: number; // wins counted toward the next chest, 0..winsPerChest-1
  chestsAvailable: number;
  chestsToday: number;
  chestsDay: string; // UTC date, YYYY-MM-DD
};

/**
 * Applies one battle result to the player's chest progress.
 * Every `winsPerChest` wins earn a chest, at most `maxChestsPerDay` per UTC day.
 * Once the daily cap is reached, wins still give rank points but don't fill the chest bar.
 */
export function applyResult(state: ChestState, won: boolean, today: string) {
  const s = { ...state };
  if (s.chestsDay !== today) {
    s.chestsDay = today;
    s.chestsToday = 0;
  }
  let earned = false;
  if (won && s.chestsToday < BATTLE.maxChestsPerDay) {
    s.chestWins += 1;
    if (s.chestWins >= BATTLE.winsPerChest) {
      s.chestWins = 0;
      s.chestsAvailable += 1;
      s.chestsToday += 1;
      earned = true;
    }
  }
  return { state: s, earned, points: won ? BATTLE.pointsPerWin : 0 };
}

export function percentages(votesA: number, votesB: number) {
  const total = votesA + votesB;
  if (total === 0) return { a: 50, b: 50 };
  const a = Math.round((votesA / total) * 100);
  return { a, b: 100 - a };
}
