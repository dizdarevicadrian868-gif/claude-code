import "server-only";
import type Stripe from "stripe";
import { PREMIUM_CURRENCY, PREMIUM_PRICE_MONTHLY, PREMIUM_PRICE_YEARLY, formatPremiumPrice, premiumCents } from "@/config/premium";

export type PriceLabels = { monthly: string; yearly: string };

/** Price labels for every screen, from the constants in config/premium.ts. */
export async function getPriceLabels(): Promise<PriceLabels> {
  return { monthly: formatPremiumPrice(PREMIUM_PRICE_MONTHLY), yearly: formatPremiumPrice(PREMIUM_PRICE_YEARLY) };
}

/**
 * True when a Stripe price charges exactly what the app shows for that plan. Checkout uses this
 * so nobody is charged a different amount than the one on screen.
 */
export function stripePriceMatches(price: Pick<Stripe.Price, "unit_amount" | "currency" | "recurring">, plan: "monthly" | "yearly") {
  const amount = plan === "yearly" ? PREMIUM_PRICE_YEARLY : PREMIUM_PRICE_MONTHLY;
  return (
    price.unit_amount === premiumCents(amount) &&
    price.currency.toUpperCase() === PREMIUM_CURRENCY &&
    price.recurring?.interval === (plan === "yearly" ? "year" : "month")
  );
}
