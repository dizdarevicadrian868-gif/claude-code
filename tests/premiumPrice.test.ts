import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { PREMIUM_CURRENCY, PREMIUM_PRICE_MONTHLY, PREMIUM_PRICE_YEARLY } from "@/config/premium";
import { getPriceLabels, stripePriceMatches } from "@/lib/premium/prices";

describe("Premium price", () => {
  it("is $4.99 a month and $39.99 a year, in USD", async () => {
    expect([PREMIUM_PRICE_MONTHLY, PREMIUM_PRICE_YEARLY, PREMIUM_CURRENCY]).toEqual([4.99, 39.99, "USD"]);
    expect(await getPriceLabels()).toEqual({ monthly: "$4.99", yearly: "$39.99" });
  });

  it("checkout only accepts a Stripe price that charges what the app shows", () => {
    expect(stripePriceMatches({ unit_amount: 499, currency: "usd", recurring: { interval: "month" } } as never, "monthly")).toBe(true);
    expect(stripePriceMatches({ unit_amount: 3999, currency: "usd", recurring: { interval: "year" } } as never, "yearly")).toBe(true);
    // The old prices are refused.
    expect(stripePriceMatches({ unit_amount: 399, currency: "usd", recurring: { interval: "month" } } as never, "monthly")).toBe(false);
    expect(stripePriceMatches({ unit_amount: 2999, currency: "usd", recurring: { interval: "year" } } as never, "yearly")).toBe(false);
    expect(stripePriceMatches({ unit_amount: 499, currency: "eur", recurring: { interval: "month" } } as never, "monthly")).toBe(false);
    expect(stripePriceMatches({ unit_amount: 499, currency: "usd", recurring: { interval: "year" } } as never, "monthly")).toBe(false);
  });
});
