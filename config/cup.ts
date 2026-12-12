/**
 * Crown Cup: a weekly 16-perfume knockout the community votes on, one or two duels a day.
 * Everything that shapes the cup lives in this one object. Premium is not an input anywhere.
 * Cup votes are not battle votes: they give no rank points, no wins and no chest progress.
 */
export const CUP = {
  /** The cup runs Monday 00:00 to the next Monday 00:00 in this time zone. */
  timeZone: "Europe/Oslo",
  size: 16,
  rounds: [
    { round: 1, id: "r16", name: "Round of 16", short: "R16", duels: 8 },
    { round: 2, id: "qf", name: "Quarterfinals", short: "QF", duels: 4 },
    { round: 3, id: "sf", name: "Semifinals", short: "SF", duels: 2 },
    { round: 4, id: "final", name: "Final", short: "Final", duels: 1 },
  ],
  /**
   * The day each duel is open, counted from Monday (0) to Sunday (6), by round and slot.
   * Mon: R16 1–4 · Tue: R16 5–8 · Wed: QF 1–2 · Thu: QF 3–4 · Fri: SF 1 · Sat: SF 2 · Sun: Final.
   */
  schedule: {
    1: [0, 0, 0, 0, 1, 1, 1, 1],
    2: [2, 2, 3, 3],
    3: [4, 5],
    4: [6],
  } as Record<number, number[]>,
  /**
   * Seeds meeting in the round of 16, duel 1 to 8. Quarterfinal k is the winner of duel 2k−1
   * against the winner of duel 2k; semifinal 1 is QF1 v QF2, semifinal 2 is QF3 v QF4.
   * With this order seeds 1 and 2 can only meet in the final.
   */
  firstRound: [
    [1, 16],
    [8, 9],
    [5, 12],
    [4, 13],
    [3, 14],
    [6, 11],
    [7, 10],
    [2, 15],
  ] as [number, number][],
  lineup: {
    /** Picked from the best-known perfumes that have a rarity and a scent family. */
    poolSize: 400,
    /** Judged on each perfume's main (first) scent family. */
    maxPerFamily: 3,
    maxPerRarity: 6,
    /** No perfume that was in any of the previous N cups. */
    noRepeatCups: 4,
  },
} as const;

/** XP for each cup vote. */
export const CUP_XP_PER_VOTE = 5;
/** Weekly bonus for voting on at least CUP_BONUS_MIN_DAYS of the 7 days, plus the "Crown Voter" badge. */
export const CUP_WEEK_BONUS_XP = 25;
export const CUP_BONUS_MIN_DAYS = 5;
