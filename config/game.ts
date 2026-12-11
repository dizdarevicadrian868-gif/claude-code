/**
 * Game balance lives here. Premium status is deliberately NOT an input to
 * anything in this file: it never affects battles, chests, odds or rank.
 */

export const RARITIES = ["common", "rare", "epic", "legendary"] as const;
export type Rarity = (typeof RARITIES)[number];

/** Chest drop odds in percent. Must sum to 100. */
export const CHEST_ODDS: Record<Rarity, number> = {
  common: 60,
  rare: 25,
  epic: 11,
  legendary: 4,
};

/**
 * Rarity is set by retail price (USD):
 *   Common under $60 · Rare $60–129 · Epic $130–249 · Legendary $250 and up.
 */
export const RARITY_PRICE_FLOORS: Record<Rarity, number> = {
  common: 0,
  rare: 60,
  epic: 130,
  legendary: 250,
};

export const BATTLE = {
  /** Votes a duel needs before the crowd majority decides wins. */
  minVotesForCrowd: 20,
  winsPerChest: 3,
  maxChestsPerDay: 5,
  /** Rank points for a winning vote. Losing votes give 0, never negative. */
  pointsPerWin: 10,
  /** Max votes per user per minute (anti-spam). */
  maxVotesPerMinute: 12,
  eloK: 24,
} as const;

/** XP granted when a chest drops a perfume you already own. */
export const DUPLICATE_XP: Record<Rarity, number> = {
  common: 10,
  rare: 25,
  epic: 60,
  legendary: 150,
};

export const RANKS = [
  { id: "novice", name: "Novice", minPoints: 0 },
  { id: "enthusiast", name: "Enthusiast", minPoints: 100 },
  { id: "connoisseur", name: "Connoisseur", minPoints: 400 },
  { id: "perfumer", name: "Perfumer", minPoints: 1200 },
  { id: "maitre", name: "Maître Parfumeur", minPoints: 3000 },
] as const;

export const SHOWCASE_SLOTS = { free: 3, premium: 9 } as const;
