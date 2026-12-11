import type Stripe from "stripe";

/**
 * Turns Stripe webhook events into rows for the `subscriptions` table.
 * Pure (no network), so it can be tested offline. The route verifies the signature first.
 */

export type SubRow = {
  user_id?: string;
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
  status?: string;
  price_id?: string | null;
  plan?: "monthly" | "yearly" | null;
  current_period_end?: string | null;
  cancel_at_period_end?: boolean;
  consent?: "adult" | "parental" | null;
  consent_at?: string | null;
  updated_at: string;
};

export type Prices = { monthly?: string; yearly?: string };

const idOf = (x: string | { id: string } | null | undefined) => (typeof x === "string" ? x : (x?.id ?? null));
const consentOf = (v: unknown) => (v === "adult" || v === "parental" ? v : null);

export function planFor(priceId: string | null | undefined, prices: Prices) {
  if (!priceId) return null;
  if (priceId === prices.monthly) return "monthly" as const;
  if (priceId === prices.yearly) return "yearly" as const;
  return null;
}

export function rowFromSubscription(sub: Stripe.Subscription, prices: Prices): SubRow {
  const item = sub.items?.data?.[0];
  // Since API 2025-03-31 the billing period lives on the subscription item.
  const end = item?.current_period_end ?? (sub as unknown as { current_period_end?: number }).current_period_end;
  const priceId = item?.price?.id ?? null;
  return {
    user_id: sub.metadata?.user_id || undefined,
    stripe_customer_id: idOf(sub.customer),
    stripe_subscription_id: sub.id,
    status: sub.status,
    price_id: priceId,
    plan: planFor(priceId, prices),
    current_period_end: end ? new Date(end * 1000).toISOString() : null,
    cancel_at_period_end: Boolean(sub.cancel_at_period_end),
    ...(consentOf(sub.metadata?.consent) ? { consent: consentOf(sub.metadata?.consent) } : {}),
    updated_at: new Date().toISOString(),
  };
}

export function rowFromCheckout(session: Stripe.Checkout.Session): SubRow | null {
  const userId = session.client_reference_id || session.metadata?.user_id;
  if (!userId || session.mode !== "subscription") return null;
  return {
    user_id: userId,
    stripe_customer_id: idOf(session.customer),
    stripe_subscription_id: idOf(session.subscription),
    consent: consentOf(session.metadata?.consent),
    consent_at: session.metadata?.consent_at || new Date((session.created ?? Date.now() / 1000) * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export const HANDLED = new Set([
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
]);

/** The row change an event asks for, or null when the event is not ours. */
export function rowForEvent(event: Stripe.Event, prices: Prices): SubRow | null {
  if (!HANDLED.has(event.type)) return null;
  if (event.type === "checkout.session.completed") return rowFromCheckout(event.data.object as Stripe.Checkout.Session);
  return rowFromSubscription(event.data.object as Stripe.Subscription, prices);
}
