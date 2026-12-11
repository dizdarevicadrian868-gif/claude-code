import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type Stripe from "stripe";
import { planFor, rowForEvent } from "@/lib/premium/webhook";

const prices = { monthly: "price_m", yearly: "price_y" };

const sub = (over: Partial<Stripe.Subscription> = {}) =>
  ({
    id: "sub_1",
    object: "subscription",
    customer: "cus_1",
    status: "active",
    cancel_at_period_end: false,
    metadata: { user_id: "u1", consent: "adult" },
    items: { data: [{ price: { id: "price_y" }, current_period_end: 1_900_000_000 }] },
    ...over,
  }) as unknown as Stripe.Subscription;

const ev = (type: string, object: unknown) => ({ type, data: { object } }) as unknown as Stripe.Event;

describe("Stripe webhook mapping", () => {
  it("maps a subscription to a row with plan, period end and consent", () => {
    const r = rowForEvent(ev("customer.subscription.updated", sub()), prices)!;
    expect(r).toMatchObject({
      user_id: "u1",
      stripe_customer_id: "cus_1",
      stripe_subscription_id: "sub_1",
      status: "active",
      plan: "yearly",
      consent: "adult",
      cancel_at_period_end: false,
    });
    expect(r.current_period_end).toBe(new Date(1_900_000_000 * 1000).toISOString());
  });

  it("records a cancellation", () => {
    expect(rowForEvent(ev("customer.subscription.deleted", sub({ status: "canceled" })), prices)!.status).toBe("canceled");
  });

  it("falls back to the customer id when metadata has no user", () => {
    const r = rowForEvent(ev("customer.subscription.updated", sub({ metadata: {} })), prices)!;
    expect(r.user_id).toBeUndefined();
    expect(r.stripe_customer_id).toBe("cus_1");
  });

  it("links the customer on checkout completion and keeps the consent", () => {
    const r = rowForEvent(
      ev("checkout.session.completed", {
        mode: "subscription",
        client_reference_id: "u1",
        customer: "cus_1",
        subscription: "sub_1",
        metadata: { consent: "parental", consent_at: "2026-12-11T10:00:00.000Z" },
      }),
      prices,
    )!;
    expect(r).toMatchObject({ user_id: "u1", consent: "parental", consent_at: "2026-12-11T10:00:00.000Z" });
  });

  it("ignores unrelated events and rejects unknown consent values", () => {
    expect(rowForEvent(ev("invoice.paid", {}), prices)).toBeNull();
    const r = rowForEvent(ev("customer.subscription.updated", sub({ metadata: { user_id: "u1", consent: "yes" } })), prices)!;
    expect(r.consent).toBeUndefined();
  });

  it("knows the plan only for our own prices", () => {
    expect(planFor("price_m", prices)).toBe("monthly");
    expect(planFor("price_other", prices)).toBeNull();
  });
});

describe("HARD RULE: Premium never affects battles, chests, odds or rank", () => {
  const dir = "supabase/migrations";
  const sql = readdirSync(dir).map((f) => [f, readFileSync(`${dir}/${f}`, "utf8")] as const);
  const fn = (name: string) => {
    const all = sql.map(([, s]) => s).join("\n");
    const start = all.lastIndexOf(`create or replace function public.${name}(`);
    return all.slice(start, all.indexOf("$$;", all.indexOf("$$", start) + 2));
  };

  it.each(["cast_vote", "next_duel", "open_chest"])("%s never checks premium or subscriptions", (name) => {
    const body = fn(name).toLowerCase();
    expect(body.length).toBeGreaterThan(100);
    expect(body).not.toMatch(/premium|subscription/);
  });

  it("battle, chest and rank logic never read premium status", () => {
    for (const f of ["lib/game/battle.ts", "lib/game/chest.ts", "lib/game/ranks.ts", "app/(tabs)/battle/actions.ts", "app/(tabs)/chests/actions.ts"]) {
      const src = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
      expect(src.toLowerCase(), f).not.toMatch(/premium|subscription/);
    }
  });

  it("in config/game.ts premium only sizes the showcase", () => {
    const src = readFileSync("config/game.ts", "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    const lines = src.split("\n").filter((l) => /premium/i.test(l));
    expect(lines).toEqual(["export const SHOWCASE_SLOTS = { free: 3, premium: 9 } as const;"]);
  });
});
