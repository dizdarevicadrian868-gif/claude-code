export const dynamic = "force-dynamic";

import Link from "next/link";
import { getPerfumes } from "@/lib/perfumes/catalog";
import { PerfumeCard } from "@/components/cards/PerfumeCard";
import { Bottle } from "@/components/bottle/Bottle";
import { RarityBadge } from "@/components/ui/rarity";
import { SectionTitle } from "@/components/ui/PageHeader";
import { Wordmark } from "@/components/ui/Wordmark";
import { ChestArt } from "@/components/chest/ChestArt";
import { BATTLE } from "@/config/game";
import { getSessionUser } from "@/lib/supabase/server";
import { rankFor, rankProgress } from "@/lib/game/ranks";
import { Crown } from "@/components/ui/Wordmark";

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
  current_duel: number | null;
  battles: number;
};

/** What a signed-in player should pick up next, most useful first. */
async function loadContinue() {
  const { db, user } = await getSessionUser();
  if (!db || !user) return null;
  const [{ data: me }, { data: quiz }] = await Promise.all([
    db.from("profiles").select("username, rank_points, chests_available, current_duel, battles").eq("id", user.id).maybeSingle<Me>(),
    db.from("quiz_results").select("top_slugs").eq("user_id", user.id).maybeSingle<{ top_slugs: string[] }>(),
  ]);
  return { me, quizTop: quiz?.top_slugs?.[0] ?? null, signedIn: true };
}

export default async function HomePage() {
  const [perfumes, cont] = await Promise.all([getPerfumes(), loadContinue()]);
  const me = cont?.me ?? null;
  const quizMatch = cont?.quizTop ? perfumes.find((p) => p.slug === cont.quizTop) : undefined;
  const pair = dailyPair(perfumes);
  const featured = [...perfumes].sort((x, y) => y.elo - x.elo).slice(0, 8);

  return (
    <div className="space-y-12">
      <header className="flex items-center justify-between pt-2">
        <Wordmark />
        <div className="flex items-center gap-4">
          <Link href="/search" aria-label="Search" className="text-mist hover:text-ivory">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
              <circle cx="11" cy="11" r="6" />
              <path d="m20 20-4.5-4.5" strokeLinecap="round" />
            </svg>
          </Link>
          <Link href="/profile" className="text-[11px] uppercase tracking-[0.2em] text-mist hover:text-ivory">
            {me ? me.username : cont ? "Profile" : "Sign in"}
          </Link>
        </div>
      </header>

      <section>
        <p className="eyebrow">Today</p>
        <h1 className="display mt-3 text-[2.75rem]">
          Find the scent <br />
          <span className="italic text-gold-grad">that wears the crown.</span>
        </h1>
      </section>

      {me && <ContinueSection me={me} quizMatch={quizMatch ? { slug: quizMatch.slug, name: quizMatch.name } : null} />}

      <section>
        <Link href="/chests" className="glass relative flex items-center gap-5 overflow-hidden rounded-3xl p-5 pr-6">
          <ChestArt size={124} priority />
          <div className="flex-1">
            <p className="eyebrow">Free chests</p>
            <p className="display mt-1 text-2xl">Open a chest</p>
            <p className="mt-1 text-xs leading-relaxed text-mist">
              Win {BATTLE.winsPerChest} battles to earn one. Up to {BATTLE.maxChestsPerDay} a day.
            </p>
          </div>
          <span className="text-gold" aria-hidden>→</span>
        </Link>
      </section>

      {pair && (
        <section aria-labelledby="daily">
          <Link href="/battle" className="glass block rounded-3xl p-5 transition-transform duration-500 active:scale-[0.98]">
            <div className="flex items-center justify-between">
              <p id="daily" className="eyebrow">Daily battle</p>
              <span className="text-[11px] text-mist">Vote →</span>
            </div>
            <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              {pair.map((p, i) => (
                <div key={p.slug} className={`flex flex-col items-center text-center ${i === 1 ? "order-3" : ""}`}>
                  <Bottle seed={p.slug} tags={p.family_tags} size={64} />
                  <p className="display mt-2 text-lg leading-tight">{p.name}</p>
                  <p className="text-[11px] text-mist">{p.house}</p>
                  <RarityBadge rarity={p.rarity} className="mt-2" />
                </div>
              ))}
              <span className="display order-2 text-2xl italic text-gold">vs</span>
            </div>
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
        <Link href="/premium" className="glass flex items-center gap-4 rounded-2xl p-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gold/40 text-gold">
            <Crown size={20} />
          </span>
          <span className="flex-1">
            <span className="eyebrow block">Premium</span>
            <span className="mt-0.5 block text-sm text-ivory">Frames, themes, 9 showcase slots and stats</span>
            <span className="block text-[11px] text-mist">Cosmetic only. Never affects battles, chests or rank.</span>
          </span>
          <span className="text-gold" aria-hidden>→</span>
        </Link>
      </section>
    </div>
  );
}

function ContinueSection({ me, quizMatch }: { me: Me; quizMatch: { slug: string; name: string } | null }) {
  const rank = rankFor(me.rank_points);
  const progress = rankProgress(me.rank_points);
  const items: { href: string; eyebrow: string; title: string; note: string }[] = [];
  if (me.chests_available > 0)
    items.push({
      href: "/chests",
      eyebrow: "Waiting for you",
      title: `Open ${me.chests_available} chest${me.chests_available === 1 ? "" : "s"}`,
      note: "Free, earned in battle",
    });
  if (me.current_duel)
    items.push({ href: "/battle", eyebrow: "Unfinished", title: "Finish your battle", note: "Your vote is still open" });
  else items.push({ href: "/battle", eyebrow: "Arena", title: me.battles ? "Next battle" : "Your first battle", note: "Read the crowd, earn chests" });
  items.push(
    quizMatch
      ? { href: `/p/${quizMatch.slug}`, eyebrow: "Your top match", title: quizMatch.name, note: "From your scent DNA" }
      : { href: "/quiz", eyebrow: "Scent DNA", title: "Take the quiz", note: "2 minutes to your profile" },
  );

  return (
    <section aria-labelledby="continue">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 id="continue" className="eyebrow">Continue</h2>
        <span className="flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] text-gold">
          <Crown size={10} /> {rank.name}
        </span>
      </div>
      {progress && (
        <div
          className="mb-4 h-[3px] overflow-hidden rounded-full bg-white/8"
          role="progressbar"
          aria-label={`${progress.remaining} points to ${progress.next.name}`}
          aria-valuenow={Math.round(progress.ratio * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-full rounded-full bg-gradient-to-r from-gold-deep to-gold-soft" style={{ width: `${progress.ratio * 100}%` }} />
        </div>
      )}
      <ul className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-1">
        {items.map((it) => (
          <li key={it.title} className="snap-start">
            <Link href={it.href} className="glass flex h-full w-44 flex-col rounded-2xl p-4">
              <span className="text-[10px] uppercase tracking-[0.2em] text-gold">{it.eyebrow}</span>
              <span className="display mt-1.5 text-xl leading-tight">{it.title}</span>
              <span className="mt-auto pt-2 text-[11px] text-mist">{it.note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
