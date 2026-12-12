"use server";
import { stripePriceMatches } from "@/lib/premium/prices";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSessionUser, supabaseAdmin } from "@/lib/supabase/server";
import { siteUrl, stripe, stripeConfigured } from "@/lib/premium/stripe";
import { getSubscription } from "@/lib/premium/status";

export type CheckoutState = { error?: string };

/** Starts Stripe Checkout. Requires the 18+ or parental-permission confirmation. */
export async function startCheckout(
  _: CheckoutState,
  form: FormData,
): Promise<CheckoutState> {
  if (!stripeConfigured()) return { error: "Premium is not set up yet." };
  const { db, user } = await getSessionUser();
  if (!db || !user) return { error: "Sign in first." };

  const plan = form.get("plan") === "yearly" ? "yearly" : "monthly";
  const consent = form.get("consent");
  if (consent !== "adult" && consent !== "parental") {
    return {
      error:
        "Please confirm you are 18 or older, or that a parent or guardian has given permission.",
    };
  }

  const { data: profile } = await db
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) return { error: "Choose a nickname first." };

  const { sub, premium } = await getSubscription(db, user.id);
  if (premium) return { error: "You already have Premium. Manage it below." };

  const s = stripe();
  const admin = supabaseAdmin();
  let customer = sub?.stripe_customer_id ?? null;
  let url: string | null = null;
  try {
    if (!customer) {
      // Only the email (which Stripe needs for receipts) and our user id. Nothing else.
      const c = await s.customers.create({
        email: user.email,
        metadata: { user_id: user.id },
      });
      customer = c.id;
      await admin
        .from("subscriptions")
        .upsert(
          {
            user_id: user.id,
            stripe_customer_id: customer,
            status: "incomplete",
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" },
        );
    }

    const priceId = plan === "yearly" ? process.env.STRIPE_PRICE_YEARLY! : process.env.STRIPE_PRICE_MONTHLY!;
    if (!stripePriceMatches(await s.prices.retrieve(priceId), plan)) {
      console.error(`Stripe price for the ${plan} plan does not match config/premium.ts; checkout refused.`);
      return { error: "Checkout is being updated. Try again soon." };
    }

    const consentAt = new Date().toISOString();
    const meta = { user_id: user.id, consent, consent_at: consentAt };
    const session = await s.checkout.sessions.create({
      mode: "subscription",
      customer,
      client_reference_id: user.id,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      metadata: meta,
      subscription_data: { metadata: meta },
      allow_promotion_codes: false,
      // Stripe fills in the session id; the page checks it with Stripe before granting anything.
      success_url: `${siteUrl()}/premium?welcome=1&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl()}/premium`,
    });
    url = session.url;
  } catch {
    return {
      error: "Could not reach the payment provider. Try again in a moment.",
    };
  }
  if (!url) return { error: "Could not start checkout. Try again." };
  redirect(url);
}

/** Opens the Stripe customer portal to change plan, update the card or cancel. */
export async function openPortal() {
  const { db, user } = await getSessionUser();
  if (!db || !user || !stripeConfigured()) redirect("/premium");
  const { sub } = await getSubscription(db, user.id);
  if (!sub?.stripe_customer_id) redirect("/premium");
  let url = "/premium?portal=error";
  try {
    const portal = await stripe().billingPortal.sessions.create({
      customer: sub.stripe_customer_id,
      return_url: `${siteUrl()}/premium`,
      // Made by `npm run stripe:setup`. Without it Stripe uses the account's default portal settings.
      ...(process.env.STRIPE_PORTAL_CONFIGURATION ? { configuration: process.env.STRIPE_PORTAL_CONFIGURATION } : {}),
    });
    url = portal.url;
  } catch {
    // Stays on /premium with a notice.
  }
  redirect(url);
}

/**
 * The Premium profile theme. The database refuses it without an active subscription.
 * Profile frames moved to the Shop (bought with Gold), so this no longer touches the frame.
 */
export async function saveCosmetics(
  _: CheckoutState,
  form: FormData,
): Promise<CheckoutState & { ok?: boolean }> {
  const { db, user } = await getSessionUser();
  if (!db || !user) return { error: "Sign in first." };
  const theme = String(form.get("theme") || "") || null;
  const { error } = await db
    .from("profiles")
    .update({ theme })
    .eq("id", user.id);
  if (error)
    return {
      error:
        error.code === "42501"
          ? "Profile themes are part of Premium."
          : "Could not save.",
    };
  revalidatePath("/profile");
  revalidatePath("/premium");
  return { ok: true };
}

/** The welcome-gift reveal was watched or skipped: do not show it again. */
export async function markGiftSeen() {
  const { db, user } = await getSessionUser();
  if (!db || !user) return;
  await db.rpc("premium_gift_seen");
}
