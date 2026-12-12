import Link from "next/link";
import { Crown } from "@/components/ui/Wordmark";
import type { CupState } from "@/lib/cup/server";
import { roundName } from "@/lib/cup/bracket";
import { roundOnDay } from "@/lib/cup/view";

/**
 * The Crown Cup at a glance, for Home and the top of the Battle tab. A calm, plain status
 * line: no countdown.
 */
export function CupCard({ state }: { state: CupState }) {
  const n = state.todays.length;
  const round = state.todays[0]?.roundName ?? roundName(roundOnDay(state.today));
  const today =
    n === 0
      ? "No duels open right now"
      : `Today: ${n} duel${n === 1 ? "" : "s"}${state.signedIn ? ` · ${state.votedToday} of ${n} voted` : ""}`;
  return (
    <Link
      href="/battle/cup"
      className="relative block overflow-hidden rounded-2xl border border-[#C9A96E]/35 bg-[radial-gradient(120%_120%_at_0%_0%,rgba(232,201,138,0.12),transparent_60%)] p-4"
    >
      <span className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-gold">
          <Crown size={12} /> Crown Cup · Week {state.cup.week}
        </span>
        <span className="text-gold" aria-hidden>
          →
        </span>
      </span>
      <span className="display mt-1.5 block text-[1.7rem] italic leading-tight text-ivory">{round}</span>
      <span className="mt-1 block text-sm text-ivory">{today}</span>
      {n > 0 && <span className="block text-[11px] text-mist">Closes tonight at midnight</span>}
      {state.champion && (
        <span className="mt-2 block border-t border-white/8 pt-2 text-[11px] text-mist">
          Last week&rsquo;s champion: <span className="text-ivory">{state.champion.perfume.perfume.name}</span>
        </span>
      )}
    </Link>
  );
}
