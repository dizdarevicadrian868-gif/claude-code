import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { BattleArena } from "@/components/battle/BattleArena";
import { PerfumeVisual } from "@/components/bottle/PerfumeVisual";
import { RarityBadge } from "@/components/ui/rarity";
import { getSessionUser } from "@/lib/supabase/server";
import { getPerfumes } from "@/lib/perfumes/catalog";
import { BATTLE, CHEST_ODDS } from "@/config/game";
import { loadDuel, type Stats } from "./actions";
import { supabaseConfigured } from "@/lib/supabase/config";
import { getCupState } from "@/lib/cup/server";
import { CupCard } from "@/components/cup/CupCard";

export const metadata = { title: "Battle" };
export const dynamic = "force-dynamic";

const header = (
  <PageHeader eyebrow="The Arena" title={<>Two scents. <span className="italic text-gold-grad">One crown.</span></>}>
    Pick the perfume you think the crowd prefers. Agree with the majority to win rank points and chests.
  </PageHeader>
);

/** The Crown Cup sits at the top of the Battle tab. Hidden if the database isn't set up. */
async function CupSection() {
  if (!supabaseConfigured) return null;
  try {
    const { user } = await getSessionUser();
    const state = await getCupState(user?.id ?? null);
    return (
      <div className="pb-6 pt-4">
        <CupCard state={state} />
      </div>
    );
  } catch {
    return null;
  }
}

export default async function BattlePage() {
  const { db, user } = await getSessionUser();

  if (!db || !user)
    return (
      <>
        <CupSection />
        <SignedOut />
      </>
    );

  const { data: profile } = await db
    .from("profiles")
    .select("rank_points, wins, battles, chest_wins, chests_available, chests_today, chests_day")
    .eq("id", user.id)
    .maybeSingle<Stats & { chests_day: string }>();

  if (!profile) {
    return (
      <>
        <CupSection />
        {header}
        <CallToAction href="/profile" label="Choose your nickname">
          Pick a nickname first, then step into the arena.
        </CallToAction>
      </>
    );
  }

  // The daily counter resets at UTC midnight; show 0 until the next vote writes it.
  const today = new Date().toISOString().slice(0, 10);
  const stats: Stats = { ...profile, chests_today: profile.chests_day === today ? profile.chests_today : 0 };
  const { duel, error } = await loadDuel();

  return (
    <>
      <CupSection />
      <header className="flex items-baseline justify-between pb-5 pt-4">
        <h1 className="display text-3xl">
          Two scents. <span className="italic text-gold-grad">One crown.</span>
        </h1>
        <span className="eyebrow">Arena</span>
      </header>
      {duel ? <BattleArena initialDuel={duel} initialStats={stats} /> : <p className="glass rounded-2xl p-5 text-sm text-mist">{error}</p>}
      <Rules />
    </>
  );
}

async function SignedOut() {
  // A preview pair so visitors see what a battle looks like. Voting needs an account.
  const all = await getPerfumes();
  const top = all.slice(0, 200);
  const day = Math.floor(Date.now() / 86_400_000);
  const pair = top.length >= 2 ? [top[(day * 31) % top.length], top[(day * 31 + 17) % top.length]] : [];
  return (
    <>
      {header}
      {pair.length === 2 && (
        <div className="relative grid grid-cols-2 gap-3" aria-label="Preview battle">
          {pair.map((p) => (
            <div key={p.slug} className="glass flex flex-col items-center rounded-3xl px-3 pb-4 pt-5 text-center">
              <PerfumeVisual perfume={p} size={84} />
              <RarityBadge rarity={p.rarity} className="mt-3" />
              <p className="display mt-2 text-xl leading-tight">{p.name}</p>
              <p className="mt-1 text-[11px] text-mist">{p.house}</p>
            </div>
          ))}
          <span aria-hidden className="display absolute left-1/2 top-[40%] grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-gold/40 bg-ink text-xl italic text-gold">
            vs
          </span>
        </div>
      )}
      <div className="mt-6">
        <CallToAction href="/profile" label="Sign in to vote">
          Sign in with your email to vote, climb the ranks and earn free chests.
        </CallToAction>
      </div>
      <Rules />
    </>
  );
}

function CallToAction({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl p-5 text-center">
      <p className="text-sm text-mist">{children}</p>
      <Link
        href={href}
        className="mt-4 inline-block w-full rounded-full bg-gradient-to-r from-gold-deep via-gold to-gold-soft py-3.5 text-sm font-medium tracking-wide text-ink"
      >
        {label}
      </Link>
    </div>
  );
}

function Rules() {
  return (
    <details className="mt-10 rounded-2xl border border-white/6 p-4 text-sm text-mist">
      <summary className="cursor-pointer text-[11px] uppercase tracking-[0.2em] text-gold">How battles work</summary>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 leading-relaxed">
        <li>You win when your vote matches the crowd majority.</li>
        <li>
          Until a battle has {BATTLE.minVotesForCrowd} votes, the perfumes&rsquo; ratings stand in for the crowd.
        </li>
        <li>
          A win gives {BATTLE.pointsPerWin} rank points. A loss costs nothing.
        </li>
        <li>
          Every {BATTLE.winsPerChest} wins earn a free chest, up to {BATTLE.maxChestsPerDay} a day. Chests can never be bought.
        </li>
        <li>
          Chest odds: Common {CHEST_ODDS.common}%, Rare {CHEST_ODDS.rare}%, Epic {CHEST_ODDS.epic}%, Legendary {CHEST_ODDS.legendary}%. Premium never changes them.
        </li>
        <li>One vote per battle. You finish each battle before the next one.</li>
      </ul>
    </details>
  );
}
