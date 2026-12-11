import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Subscription = {
  status: string;
  plan: "monthly" | "yearly" | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  stripe_customer_id: string | null;
};

/** Same rule as the SQL is_premium(): active, trialing or past_due, and not past the period end. */
export function isActive(s: Pick<Subscription, "status" | "current_period_end"> | null | undefined, now = Date.now()) {
  if (!s) return false;
  if (!["active", "trialing", "past_due"].includes(s.status)) return false;
  return !s.current_period_end || new Date(s.current_period_end).getTime() > now;
}

/** The caller's own subscription (RLS: you can only read your own). */
export async function getSubscription(db: SupabaseClient, userId: string) {
  const { data } = await db
    .from("subscriptions")
    .select("status, plan, current_period_end, cancel_at_period_end, stripe_customer_id")
    .eq("user_id", userId)
    .maybeSingle<Subscription>();
  return { sub: data, premium: isActive(data) };
}

/** Whether another player is Premium (for showing cosmetics on public profiles). */
export async function isPremiumUser(db: SupabaseClient, userId: string) {
  const { data } = await db.rpc("is_premium", { uid: userId });
  return data === true;
}
