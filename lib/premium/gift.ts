import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DUPLICATE_XP, type Rarity } from "@/config/game";
import { PREMIUM_GIFT_COUNT, PREMIUM_GIFT_RARITY } from "@/config/premium";
import { getPerfumes } from "@/lib/perfumes/catalog";
import { stripe, stripeConfigured } from "./stripe";
import { getPriceLabels } from "./prices";
import type { PremiumOffer } from "@/config/premium";
import { checkoutIsPaid, type GiftTarget } from "./webhook";
import type { Reveal } from "@/app/(tabs)/chests/actions";

export type GiftStatus = "granted" | "already_claimed" | "no_profile" | "pool_empty" | "no_user" | "error";

/**
 * Gives the one-time Premium welcome gift. Call it only after Stripe has confirmed a payment
 * (the signature-checked webhook or a checkout session fetched from Stripe on the server).
 * The database function decides everything and is idempotent: once per account, ever.
 */
export async function grantPremiumGift(admin: SupabaseClient, target: GiftTarget): Promise<GiftStatus> {
  let userId = target.userId;
  if (!userId && target.customerId) {
    const { data } = await admin
      .from("subscriptions")
      .select("user_id")
      .eq("stripe_customer_id", target.customerId)
      .maybeSingle<{ user_id: string }>();
    userId = data?.user_id ?? null;
  }
  if (!userId) return "no_user";
  const { data, error } = await admin.rpc("grant_premium_gift", {
    p_uid: userId,
    p_rarity: PREMIUM_GIFT_RARITY,
    p_count: PREMIUM_GIFT_COUNT,
    p_dup_xp: DUPLICATE_XP[PREMIUM_GIFT_RARITY],
    p_ref: target.ref,
  });
  if (error) return "error";
  return ((data as { status?: GiftStatus } | null)?.status ?? "error") as GiftStatus;
}

/**
 * The success page's check: fetches the checkout session from Stripe (never trusting the
 * browser), makes sure it belongs to this user and is paid, then grants the gift.
 * Lets the gift arrive right away even if the webhook is a few seconds behind.
 */
export async function claimFromCheckoutSession(admin: SupabaseClient, sessionId: string, userId: string): Promise<GiftStatus> {
  if (!stripeConfigured() || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return "error";
  try {
    const s = await stripe().checkout.sessions.retrieve(sessionId);
    const owner = s.client_reference_id || s.metadata?.user_id;
    if (owner !== userId || !checkoutIsPaid(s)) return "error";
    return await grantPremiumGift(admin, { userId, customerId: null, ref: s.id });
  } catch {
    return "error";
  }
}

/** Whether this account has had its welcome gift (the gift card is shown only until then). */
export async function giftClaimed(db: SupabaseClient, userId: string) {
  const { data } = await db.from("profiles").select("premium_gift_claimed").eq("id", userId).maybeSingle<{ premium_gift_claimed: boolean }>();
  return Boolean(data?.premium_gift_claimed);
}

type GiftItem = { perfume_id: number; rarity: Rarity; duplicate: boolean; xp_gained: number };

/** The welcome gift, as a reveal, if the player has not seen it yet. */
export async function unseenGift(db: SupabaseClient, userId: string): Promise<Reveal | null> {
  const { data } = await db
    .from("premium_gifts")
    .select("items, seen_at")
    .eq("user_id", userId)
    .maybeSingle<{ items: GiftItem[]; seen_at: string | null }>();
  const item = data && !data.seen_at ? data.items?.[0] : null;
  if (!item) return null;
  const p = (await getPerfumes()).find((x) => String(x.id) === String(item.perfume_id));
  if (!p) return null;
  const { count } = await db.from("collection").select("perfume_id", { count: "exact", head: true }).eq("user_id", userId);
  return {
    perfume: {
      slug: p.slug,
      name: p.name,
      house: p.house,
      family_tags: p.family_tags,
      image_url: p.image_url ?? null,
      image_credit: p.image_credit ?? null,
      image_license: p.image_license ?? null,
    },
    rarity: item.rarity,
    duplicate: item.duplicate,
    xpGained: item.xp_gained,
    chestsAvailable: 0,
    collectionSize: count ?? 0,
  };
}

/** What the Premium popup shows: prices, and the gift card unless this account already had it. */
export async function premiumOffer(db: SupabaseClient | null, userId: string | null): Promise<PremiumOffer> {
  const [prices, claimed] = await Promise.all([getPriceLabels(), db && userId ? giftClaimed(db, userId) : Promise.resolve(false)]);
  return { ...prices, giftAvailable: !claimed };
}
