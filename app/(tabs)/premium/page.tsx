import Link from "next/link";
import { CheckoutForm } from "@/components/premium/CheckoutForm";
import { Cosmetics } from "@/components/premium/Cosmetics";
import { Crown } from "@/components/ui/Wordmark";
import { getSessionUser } from "@/lib/supabase/server";
import { getSubscription } from "@/lib/premium/status";
import { getPriceLabels } from "@/lib/premium/prices";
import { stripeConfigured } from "@/lib/premium/stripe";
import { openPortal } from "./actions";
import { SHOWCASE_SLOTS } from "@/config/game";
import { PREMIUM_FAIR_PLAY } from "@/config/premium";
import { GiftCard, GIFT_FINE_PRINT } from "@/components/premium/GiftCard";
import { GiftReveal } from "@/components/premium/GiftReveal";
import { claimFromCheckoutSession, giftClaimed, unseenGift } from "@/lib/premium/gift";
import { supabaseAdmin } from "@/lib/supabase/server";

export const metadata = { title: "Premium" };
export const dynamic = "force-dynamic";

const PERKS = [
  ["Bigger showcase", `Show off ${SHOWCASE_SLOTS.premium} perfumes on your profile instead of ${SHOWCASE_SLOTS.free}.`],
  ["Members' frame and themes", "Claim the members' frame of the month (yours to keep) and pick one of three profile themes."],
  ["Patron badge", "A small crown next to your name."],
  ["Detailed stats", "Your crowd-reading accuracy, best win streak and favourite scent families."],
] as const;

export default async function PremiumPage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string; portal?: string; session_id?: string }>;
}) {
  const { welcome, portal, session_id } = await searchParams;
  const { db, user } = await getSessionUser();
  // Back from Stripe Checkout: ask Stripe (not the browser) whether this checkout is paid,
  // and if so give the welcome gift now instead of waiting for the webhook. Idempotent.
  if (user && welcome && session_id) await claimFromCheckoutSession(supabaseAdmin(), session_id, user.id);
  const [claimed, gift] = db && user ? await Promise.all([giftClaimed(db, user.id), unseenGift(db, user.id)]) : [false, null];
  const [prices, subInfo, profile] = await Promise.all([
    getPriceLabels(),
    db && user ? getSubscription(db, user.id) : Promise.resolve({ sub: null, premium: false }),
    db && user
      ? db.from("profiles").select("frame, theme").eq("id", user.id).maybeSingle<{ frame: string | null; theme: string | null }>().then((r) => r.data)
      : Promise.resolve(null),
  ]);
  const { sub, premium } = subInfo;
  const testMode = process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_");

  return (
    <div className="space-y-10">
      <header className="pt-6">
        <p className="eyebrow flex items-center gap-1.5">
          <Crown size={12} /> Scent Crown Premium
        </p>
        <h1 className="display mt-3 text-[2.6rem]">
          Wear it <span className="italic text-gold-grad">your way.</span>
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-mist">Cosmetics and statistics for the collector.</p>
      </header>

      {!premium && !claimed && <GiftCard />}
      {gift && <GiftReveal reveal={gift} />}

      <div className="rounded-2xl border border-gold/40 p-4 text-sm leading-relaxed">
        <p className="text-[11px] uppercase tracking-[0.2em] text-gold">Fair play promise</p>
        <p className="mt-1.5 text-ivory">
          {PREMIUM_FAIR_PLAY}
        </p>
      </div>

      <ul className="space-y-4">
        {PERKS.map(([title, text]) => (
          <li key={title} className="flex gap-3">
            <span className="mt-1 text-gold" aria-hidden>
              <Crown size={14} />
            </span>
            <span>
              <span className="block text-sm text-ivory">{title}</span>
              <span className="block text-xs leading-relaxed text-mist">{text}</span>
            </span>
          </li>
        ))}
      </ul>

      {portal === "error" && (
        <p role="alert" className="text-sm text-[#e08a7a]">Could not open subscription management. Try again in a moment.</p>
      )}
      {welcome && !premium && (
        <p role="status" className="glass rounded-2xl p-4 text-sm text-mist">
          {gift
            ? "Thanks! Your payment is confirmed and your welcome gift is in your collection. Premium switches on as soon as Stripe confirms the subscription, usually within seconds."
            : "Thanks! Your payment is being confirmed. This page updates as soon as Stripe tells us, usually within seconds."}
        </p>
      )}

      {!user ? (
        <Link
          href="/profile"
          className="block w-full rounded-full bg-gradient-to-r from-gold-deep via-gold to-gold-soft py-3.5 text-center text-sm font-medium tracking-wide text-ink"
        >
          Sign in to get Premium
        </Link>
      ) : premium && sub ? (
        <section className="space-y-6">
          <div className="glass rounded-2xl p-5">
            <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-gold">
              <Crown size={12} /> You are a Patron
            </p>
            <p className="mt-2 text-sm text-mist">
              {sub.plan === "yearly" ? "Yearly" : "Monthly"} plan ·{" "}
              {sub.cancel_at_period_end ? "ends" : "renews"}{" "}
              {sub.current_period_end ? new Date(sub.current_period_end).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "soon"}
              {sub.status === "past_due" && " · payment needs attention"}
            </p>
            {stripeConfigured() && (
              <form action={openPortal} className="mt-4">
                <button className="w-full rounded-full border border-gold/50 py-2.5 text-sm text-gold">
                  Manage or cancel subscription
                </button>
              </form>
            )}
          </div>
          <Cosmetics theme={profile?.theme ?? null} />
          <Link href="/profile" className="block text-center text-[11px] uppercase tracking-[0.2em] text-gold">
            See your profile and stats
          </Link>
        </section>
      ) : (
        <section id="join" className="scroll-mt-6">
          {!stripeConfigured() && (
            <p className="mb-5 rounded-2xl border border-white/10 p-4 text-sm text-mist">
              Premium isn&rsquo;t switched on yet. The owner of this app still needs to add Stripe keys.
            </p>
          )}
          {testMode && (
            <p className="mb-5 text-[11px] text-smoke">Test mode: no real money is charged. Use card 4242 4242 4242 4242.</p>
          )}
          <CheckoutForm prices={prices} enabled={stripeConfigured()} giftAvailable={!claimed} finePrint={GIFT_FINE_PRINT} />
        </section>
      )}

      <p className="text-[11px] leading-relaxed text-smoke">
        No ads, no affiliate links, and chests can never be bought. See <Link href="/terms" className="underline">Terms</Link> and{" "}
        <Link href="/privacy" className="underline">Privacy</Link>.
      </p>
    </div>
  );
}
