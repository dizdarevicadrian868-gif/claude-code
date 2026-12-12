import Link from "next/link";
import { getSessionUser } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/config";
import { devTools, getCupState } from "@/lib/cup/server";
import { roundOnDay } from "@/lib/cup/view";
import { CUP_BONUS_MIN_DAYS, CUP_WEEK_BONUS_XP, CUP_XP_PER_VOTE } from "@/config/cup";
import { Crown } from "@/components/ui/Wordmark";
import { CupDuelCard } from "@/components/cup/CupDuelCard";
import { BracketOverview, RoundTabs } from "@/components/cup/CupBracket";
import { ChampionCard, ChampionMoment } from "@/components/cup/Champion";
import { DevCupPanel } from "@/components/cup/DevCupPanel";

export const metadata = { title: "Crown Cup" };
export const dynamic = "force-dynamic";

export default async function CupPage() {
  if (!supabaseConfigured) {
    return (
      <div className="pt-6">
        <BackLink />
        <p className="glass mt-6 rounded-2xl p-5 text-sm text-mist">The Crown Cup needs the database. Add the Supabase keys to .env.local.</p>
      </div>
    );
  }
  const { user } = await getSessionUser();
  const state = await getCupState(user?.id ?? null);
  const today = state.todays;

  return (
    <div className="space-y-10 pt-6">
      <div>
        <BackLink />
        <header className="mt-5">
          <p className="eyebrow flex items-center gap-1.5">
            <Crown size={12} /> Crown Cup · Week {state.cup.week}
          </p>
          <h1 className="display mt-2 text-[2.6rem] leading-none">
            Sixteen scents. <span className="italic text-gold-grad">One crown.</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-mist">
            A new knockout every week. One vote per duel; results appear after midnight, when the duel closes.
          </p>
        </header>
      </div>

      {state.champion && (
        <>
          <ChampionCard champion={state.champion} />
          <ChampionMoment champion={state.champion} />
        </>
      )}

      <section aria-labelledby="cup-today" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 id="cup-today" className="display text-2xl">
            Today
          </h2>
          {today.length > 0 && (
            <span className="text-[11px] text-mist">
              {state.signedIn ? `${state.votedToday} of ${today.length} voted · ` : ""}Closes tonight at midnight
            </span>
          )}
        </div>
        {today.length ? (
          today.map((d) => <CupDuelCard key={d.id} duel={d} signedIn={state.signedIn} />)
        ) : (
          <p className="glass rounded-2xl p-5 text-sm text-mist">No duels are open right now. The next ones open at midnight.</p>
        )}
      </section>

      <section aria-labelledby="cup-rounds" className="space-y-4">
        <h2 id="cup-rounds" className="display text-2xl">
          Rounds
        </h2>
        <RoundTabs key={roundOnDay(state.today)} duels={state.duels} initialRound={roundOnDay(state.today)} />
      </section>

      <section aria-labelledby="cup-bracket" className="space-y-3">
        <h2 id="cup-bracket" className="display text-2xl">
          The bracket
        </h2>
        <BracketOverview duels={state.duels} />
        <p className="text-[11px] leading-relaxed text-smoke">
          Most votes wins. A tie, or a duel with no votes, goes to the higher seed (the lower number).
        </p>
      </section>

      <section className="rounded-2xl border border-white/6 p-4 text-[12px] leading-relaxed text-mist">
        <p>
          Each cup vote gives {CUP_XP_PER_VOTE} XP. Vote on at least {CUP_BONUS_MIN_DAYS} of the 7 days for a {CUP_WEEK_BONUS_XP} XP bonus and the
          Crown Voter badge. Missing a day costs nothing.
        </p>
        <p className="mt-2 text-smoke">
          Cup votes are separate from battles: no rank points, wins or chest progress. Votes are private; only totals are shown once a duel closes.
        </p>
      </section>

      <Link href="/battle/cup/champions" className="block text-center text-[11px] uppercase tracking-[0.2em] text-gold">
        Hall of Fame →
      </Link>

      {devTools() && <DevCupPanel now={state.now} />}
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/battle" className="text-[11px] uppercase tracking-[0.2em] text-mist hover:text-ivory">
      ← Battle
    </Link>
  );
}
