export const dynamic = "force-dynamic";

import Link from "next/link";
import { getPerfumes } from "@/lib/perfumes/catalog";
import { PerfumeCard } from "@/components/cards/PerfumeCard";
import { PerfumeVisual } from "@/components/bottle/PerfumeVisual";
import { RarityBadge } from "@/components/ui/rarity";
import { SectionTitle } from "@/components/ui/PageHeader";
import { Bottle } from "@/components/bottle/Bottle";
import { ARCHETYPES } from "@/lib/bottles/archetypes";
import { BATTLE } from "@/config/game";
import { PREMIUM_FAIR_PLAY } from "@/config/premium";
import { getSessionUser } from "@/lib/supabase/server";
import { Crown } from "@/components/ui/Wordmark";
import { ScentIcon } from "@/components/ui/ScentIcon";
import { PremiumPopup } from "@/components/premium/PremiumPopup";
import { GiftCard, GIFT_FINE_PRINT } from "@/components/premium/GiftCard";
import { getSubscription } from "@/lib/premium/status";
import { premiumOffer } from "@/lib/premium/gift";
import { getCupState } from "@/lib/cup/server";
import { supabaseConfigured } from "@/lib/supabase/config";
import { CupCard } from "@/components/cup/CupCard";

function dailyPair<T>(items: T[]): [T, T] | null {
  if (items.length < 2) return null;
  const day = Math.floor(Date.now() / 86_400_000);
  const a = (day * 7919) % items.length;
  const b = (a + 1 + ((day * 104729) % (items.length - 1))) % items.length;
  return [items[a], items[b]];
}

type Me = {
  username: string;
  rank_points: number;
  chests_available: number;
  chest_wins: number;
};

/** What a signed-in player should pick up next, most useful first. */
async function loadContinue() {
  const { db, user } = await getSessionUser();
  if (!db || !user) return null;
  const [{ data: me }, { data: quiz }] = await Promise.all([
    db.from("profiles").select("username, rank_points, chests_available, chest_wins").eq("id", user.id).maybeSingle<Me>(),
    db.from("quiz_results").select("top_slugs").eq("user_id", user.id).maybeSingle<{ top_slugs: string[] }>(),
  ]);
  return { me, quizTop: quiz?.top_slugs?.[0] ?? null, signedIn: true };
}

/** This week's Crown Cup, if the database is set up. The home page works without it. */
async function loadCup() {
  if (!supabaseConfigured) return null;
  try {
    const { user } = await getSessionUser();
    return await getCupState(user?.id ?? null);
  } catch {
    return null;
  }
}

/** Premium members get a plain link; everyone else gets the Premium popup. */
async function loadPremium() {
  const { db, user } = await getSessionUser();
  const premium = db && user ? (await getSubscription(db, user.id)).premium : false;
  return { premium, offer: premium ? null : await premiumOffer(db, user?.id ?? null) };
}

export default async function HomePage() {
  const [perfumes, cont, prem, cup] = await Promise.all([getPerfumes(), loadContinue(), loadPremium(), loadCup()]);
  const me = cont?.me ?? null;
  const quizMatch = cont?.quizTop ? perfumes.find((p) => p.slug === cont.quizTop) : undefined;
  const pair = dailyPair(perfumes);
  const featured = [...perfumes].sort((x, y) => y.elo - x.elo).slice(0, 8);

  const wins = Math.min(me?.chest_wins ?? 0, BATTLE.winsPerChest);
  const waiting = me?.chests_available ?? 0;

  const premiumCard = (
    <>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gold/40 text-gold">
        <Crown size={20} />
      </span>
      <span className="flex-1">
        <span className="eyebrow block">Premium</span>
        <span className="mt-0.5 block text-sm text-ivory">Members&apos; frame, themes, 9 showcase slots and stats</span>
        <span className="block text-[11px] leading-snug text-mist">{PREMIUM_FAIR_PLAY}</span>
      </span>
      <span className="text-gold" aria-hidden>
        →
      </span>
    </>
  );

  return (
    <div className="space-y-12">
      <div className="relative -mx-5 -mt-4 px-5 pt-4">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[460px]"
          style={{ background: "radial-gradient(120% 70% at 30% 0%, rgba(201,169,110,0.32), rgba(11,11,14,0) 72%)" }}
        />
        <header className="flex items-center justify-between pt-2">
          <span className="flex items-center gap-2 text-gold">
            <Crown size={20} />
            <span className="display text-2xl italic text-ivory">
              Scent <span className="text-gold-grad">Crown</span>
            </span>
          </span>
          <div className="flex items-center gap-5">
            <Link href="/search" aria-label="Search" className="text-gold hover:text-gold-soft">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                <circle cx="11" cy="11" r="6" />
                <path d="m20 20-4.5-4.5" strokeLinecap="round" />
              </svg>
            </Link>
            <Link href="/profile" className="max-w-[9rem] truncate text-[11px] font-semibold uppercase tracking-[0.22em] text-ivory">
              {me ? me.username : cont ? "Profile" : "Sign in"}
            </Link>
          </div>
        </header>

        <section className="pt-6">
          <p className="eyebrow">Today</p>
          <h1 className="display mt-2 text-[2.6rem] leading-[1.05] italic">
            Find the scent <br />
            <span className="text-gold-grad">that wears the crown.</span>
          </h1>

          <div className="relative mt-4 flex items-end justify-center gap-1" aria-hidden>
            <span
              className="absolute inset-x-6 bottom-0 h-24 rounded-[50%]"
              style={{ background: "radial-gradient(50% 50% at 50% 70%, rgba(201,169,110,0.22), transparent)" }}
            />
            <Bottle spec={ARCHETYPES.gem} tags={["floral"]} size={92} />
            <Bottle spec={{ ...ARCHETYPES.drop, w: 58, h: 78, cap: "sphere", capW: 20, neck: 6 }} tags={["aquatic"]} size={128} />
            <Bottle spec={ARCHETYPES.monolith} tags={["amber"]} size={92} />
          </div>

          <Link
            href="/quiz"
            className="mt-4 flex items-center justify-center gap-3 rounded-2xl py-4 text-sm font-semibold uppercase tracking-[0.24em] text-ink shadow-[0_12px_40px_-12px_rgba(201,169,110,0.7)]"
            style={{ background: "linear-gradient(100deg, #ecd9a8, #c9a96e 55%, #a8874f)" }}
          >
            {quizMatch ? "See my scent DNA" : "Find my scent"} <span aria-hidden>→</span>
          </Link>
          <p className="mt-2.5 text-center text-xs text-mist">{quizMatch ? `Your top match: ${quizMatch.name}` : "Takes about a minute"}</p>
        </section>
      </div>

      {cup && (
        <section aria-label="Crown Cup" className="!mt-8">
          <CupCard state={cup} />
        </section>
      )}

      {pair && (
        <section aria-labelledby="daily" className="!mt-8 space-y-3">
          <Link href="/battle" className="glass block rounded-3xl p-5 transition-transform duration-500 active:scale-[0.98]">
            <div className="flex items-center justify-between">
              <p id="daily" className="eyebrow">Daily battle</p>
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Vote →</span>
            </div>
            <div className="relative mt-4 grid grid-cols-2 gap-6">
              <span aria-hidden className="absolute inset-y-0 left-1/2 w-px bg-gradient-to-b from-transparent via-gold/40 to-transparent" />
              <span className="display absolute left-1/2 top-[30%] grid h-10 w-10 -translate-x-1/2 place-items-center rounded-full border border-gold/60 bg-ink text-base italic text-gold">
                vs
              </span>
              {pair.map((p) => (
                <div key={p.slug} className="flex min-w-0 flex-col items-center text-center">
                  <PerfumeVisual perfume={p} size={64} />
                  <p className="display mt-2 line-clamp-2 text-xl italic leading-tight">{p.name}</p>
                  <p className="mt-0.5 truncate text-[10px] uppercase tracking-[0.22em] text-mist">{p.house}</p>
                  {p.rarity ? (
                    <RarityBadge rarity={p.rarity} className="mt-2" />
                  ) : (
                    p.family_tags[0] && (
                      <p className="mt-2 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-smoke">
                        <ScentIcon tag={p.family_tags[0]} size={18} />
                        {p.family_tags[0]}
                      </p>
                    )
                  )}
                </div>
              ))}
            </div>
          </Link>

          <Link href="/chests" className="glass flex items-center gap-4 rounded-2xl px-5 py-4">
            <ChestIcon />
            <span className="min-w-0 flex-1">
              <span className="display block text-xl italic leading-tight">
                {waiting > 0 ? `${waiting} chest${waiting === 1 ? "" : "s"} to open` : "Free chests"}
              </span>
              <span className="block text-xs text-mist">
                Win {BATTLE.winsPerChest} battles to earn one
              </span>
            </span>
            <span className="flex gap-1.5" role="img" aria-label={`${wins} of ${BATTLE.winsPerChest} wins toward the next chest`}>
              {Array.from({ length: BATTLE.winsPerChest }, (_, i) => (
                <span key={i} className={`h-2 w-2 rounded-full ${i < wins ? "bg-gold" : "border border-gold/50"}`} />
              ))}
            </span>
            <span className="text-gold" aria-hidden>→</span>
          </Link>
        </section>
      )}

      <section>
        <SectionTitle
          action={
            <Link href="/top?tab=perfumes" className="text-[11px] uppercase tracking-[0.2em] text-mist">
              All →
            </Link>
          }
        >
          Highest rated
        </SectionTitle>
        <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-2 snap-x">
          {featured.map((p) => (
            <Link key={p.slug} href={`/p/${p.slug}`} className="snap-start">
              <PerfumeCard perfume={p} size="sm" />
            </Link>
          ))}
        </div>
      </section>

      <section>
        {prem.offer ? (
          <PremiumPopup
            offer={prem.offer}
            giftCard={<GiftCard compact />}
            finePrint={GIFT_FINE_PRINT}
            className="glass flex w-full items-center gap-4 rounded-2xl p-4 text-left"
          >
            {premiumCard}
          </PremiumPopup>
        ) : (
          <Link href="/premium" className="glass flex items-center gap-4 rounded-2xl p-4">
            {premiumCard}
          </Link>
        )}
      </section>
    </div>
  );
}

function ChestIcon() {
  return (
    <svg viewBox="0 0 32 32" width="34" height="34" fill="none" stroke="var(--color-gold)" strokeWidth="1.3" strokeLinejoin="round" aria-hidden>
      <path d="M4 14V11a5 5 0 0 1 5-5h14a5 5 0 0 1 5 5v3" />
      <rect x="4" y="14" width="24" height="12" rx="1.5" />
      <path d="M4 14h24M11 6v8M21 6v8" />
      <rect x="13.5" y="12" width="5" height="6" rx="1" />
    </svg>
  );
}
