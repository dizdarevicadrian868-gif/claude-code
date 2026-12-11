import { CHEST_ODDS, DUPLICATE_XP, RARITIES, type Rarity } from "@/config/game";

/**
 * Chest rules. The database function `open_chest` (migration 0008) does the real roll with the
 * same cumulative thresholds; tests/chest.test.ts checks that they match config/game.ts.
 * Premium is deliberately not an input.
 */

/** Cumulative upper bounds in percent, in rarity order: common 60, rare 85, epic 96, legendary 100. */
export function cumulativeOdds(): { rarity: Rarity; upTo: number }[] {
  let sum = 0;
  return RARITIES.map((rarity) => ({ rarity, upTo: (sum += CHEST_ODDS[rarity]) }));
}

/** Maps a uniform roll in [0, 1) to a rarity. */
export function rarityForRoll(roll: number): Rarity {
  const pct = Math.min(Math.max(roll, 0), 0.999999) * 100;
  for (const { rarity, upTo } of cumulativeOdds()) if (pct < upTo) return rarity;
  return "legendary";
}

export function duplicateXp(rarity: Rarity): number {
  return DUPLICATE_XP[rarity];
}
