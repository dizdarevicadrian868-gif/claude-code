import "server-only";
import { unstable_cache } from "next/cache";
import { stripe, stripeConfigured } from "./stripe";

export type PriceLabels = { monthly: string; yearly: string };
const FALLBACK: PriceLabels = { monthly: "$3.99", yearly: "$29.99" };

function format(amount: number | null, currency: string) {
  if (amount == null) return null;
  return new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(amount / 100);
}

/** Price labels read from the Stripe prices named in the env, cached for an hour. */
export const getPriceLabels = unstable_cache(
  async (): Promise<PriceLabels> => {
    if (!stripeConfigured()) return FALLBACK;
    try {
      const [m, y] = await Promise.all([
        stripe().prices.retrieve(process.env.STRIPE_PRICE_MONTHLY!),
        stripe().prices.retrieve(process.env.STRIPE_PRICE_YEARLY!),
      ]);
      return {
        monthly: format(m.unit_amount, m.currency) ?? FALLBACK.monthly,
        yearly: format(y.unit_amount, y.currency) ?? FALLBACK.yearly,
      };
    } catch {
      return FALLBACK;
    }
  },
  ["stripe-price-labels"],
  { revalidate: 3600 },
);
