import type { Rarity } from "./game";

/**
 * The Shop: looks only. Everything is bought with Gold, which is earned in the app.
 * Real money is never involved, nothing is random, and every price is fixed and visible.
 * Nothing here is read by battles, chests, drop odds, rarity, XP or rank.
 */

export type ShopKind = "frame" | "card";
export type ShopTier = Rarity;

export type ShopItem = {
  id: string;
  type: ShopKind;
  name: string;
  tier: ShopTier;
  /** Price in Gold. 0 for the free default card and the members' item. */
  price: number;
  /** Members' item: only Premium members can claim it. Once claimed it is kept for good. */
  premiumOnly: boolean;
  /** The free default (the Noir card). Owned by everyone, never bought. */
  isDefault?: boolean;
  /** Members' item of the month: the month it is offered in (YYYY-MM, Europe/Oslo). */
  month?: string;
};

export const SHOP_ITEMS: readonly ShopItem[] = [
  // Profile frames
  { id: "gold-classic", type: "frame", name: "Gold Classic", tier: "common", price: 100, premiumOnly: false },
  { id: "rose-pearl", type: "frame", name: "Rose Pearl", tier: "rare", price: 350, premiumOnly: false },
  { id: "obsidian", type: "frame", name: "Obsidian", tier: "rare", price: 400, premiumOnly: false },
  { id: "laurel-wreath", type: "frame", name: "Laurel Wreath", tier: "epic", price: 900, premiumOnly: false },
  { id: "sapphire-halo", type: "frame", name: "Sapphire Halo", tier: "epic", price: 1100, premiumOnly: false },
  { id: "crown-halo", type: "frame", name: "Crown Halo", tier: "legendary", price: 2000, premiumOnly: false },
  { id: "aurora-gold", type: "frame", name: "Aurora Gold", tier: "legendary", price: 0, premiumOnly: true, month: "2026-12" },
  // Card designs (the share card, Post and Story)
  { id: "noir", type: "card", name: "Noir", tier: "common", price: 0, premiumOnly: false, isDefault: true },
  { id: "ivory", type: "card", name: "Ivory", tier: "rare", price: 250, premiumOnly: false },
  { id: "velvet-rose", type: "card", name: "Velvet Rose", tier: "rare", price: 400, premiumOnly: false },
  { id: "emerald", type: "card", name: "Emerald", tier: "epic", price: 800, premiumOnly: false },
  { id: "midnight", type: "card", name: "Midnight", tier: "epic", price: 900, premiumOnly: false },
  { id: "gold-foil", type: "card", name: "Gold Foil", tier: "legendary", price: 1800, premiumOnly: false },
];

export const DEFAULT_CARD = "noir";

/** Gold amounts. Kept in step with public.gold_amount() in migration 0012 (a test checks). */
export const GOLD = {
  /** A chest perfume you already own. Given on top of the duplicate XP, which is unchanged. */
  duplicate: { common: 5, rare: 12, epic: 30, legendary: 75 } satisfies Record<Rarity, number>,
  /** One Crown Cup vote. */
  cupVote: 3,
  /** The weekly Crown Voter badge. */
  crownVoter: 50,
  /** Reaching a new rank, once per rank. */
  rankUp: 100,
} as const;

/** Development only: how much the "Add Gold" button gives. */
export const DEV_GOLD_STEP = 1000;

export const SHOP_FAIR_PLAY = "Prices in Gold, earned in the app. Looks only. Never changes battles, chests, drop odds or rank.";

export const shopItem = (id: string | null | undefined) => SHOP_ITEMS.find((i) => i.id === id) ?? null;
export const itemsOf = (type: ShopKind) => SHOP_ITEMS.filter((i) => i.type === type);
