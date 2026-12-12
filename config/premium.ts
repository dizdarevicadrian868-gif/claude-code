import type { Rarity } from "./game";

/**
 * The one-time Premium welcome gift. All of its settings live here.
 * It is a gift, not a chest: it never touches chest counts, battle wins, drop odds or rank.
 * Duplicate XP (when the player already owns every perfume of this rarity) uses DUPLICATE_XP.
 */
export const PREMIUM_GIFT_RARITY: Rarity = "legendary";
export const PREMIUM_GIFT_COUNT = 1;

/**
 * The Premium price. Every price shown in the app is formatted from these, and checkout refuses
 * to start if the Stripe prices in STRIPE_PRICE_MONTHLY / STRIPE_PRICE_YEARLY don't match them.
 */
export const PREMIUM_CURRENCY = "USD";
export const PREMIUM_PRICE_MONTHLY = 4.99;
export const PREMIUM_PRICE_YEARLY = 39.99;

/** "$4.99" */
export const formatPremiumPrice = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: PREMIUM_CURRENCY }).format(amount);

/** The amount in cents, as Stripe stores it. */
export const premiumCents = (amount: number) => Math.round(amount * 100);

/** The fair-play statement, used wherever the app explains what Premium does and does not do. */
export const PREMIUM_FAIR_PLAY =
  "Premium never changes drop odds, rank or battle results, and chests are always free and earned. Premium members get one Legendary perfume as a one-time welcome gift.";

/** What the Premium popup needs: price labels and whether this account can still get the gift. */
export type PremiumOffer = { monthly: string; yearly: string; giftAvailable: boolean };
