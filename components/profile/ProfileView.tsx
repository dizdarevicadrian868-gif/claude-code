import { rankFor, rankProgress, winRate } from "@/lib/game/ranks";
import { SHOWCASE_SLOTS } from "@/config/game";
import { Crown } from "@/components/ui/Wordmark";
import type { Profile } from "@/lib/game/types";

export function ProfileView({ profile, own }: { profile: Profile; own?: boolean }) {
  const rank = rankFor(profile.rank_points);
  const progress = rankProgress(profile.rank_points);
  const rate = Math.round(winRate(profile.wins, profile.battles) * 100);
  const slots = SHOWCASE_SLOTS.free;

  return (
    <div className="space-y-10">
      <header className="pt-6 text-center">
        <div className="mx-auto grid h-24 w-24 place-items-center rounded-full border border-gold/40 bg-ink-2 text-gold shadow-[0_0_40px_-10px_rgba(201,169,110,0.6)]">
          <span className="display text-4xl uppercase">{profile.username.slice(0, 1)}</span>
        </div>
        <h1 className="display mt-5 text-4xl">{profile.username}</h1>
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.22em] text-gold">
          <Crown size={13} /> {rank.name}
        </p>
        {own && !profile.is_public && <p className="mt-2 text-[11px] text-smoke">Private profile, only you can see it</p>}
      </header>

      {progress && (
        <div>
          <div className="flex justify-between text-[11px] text-mist">
            <span>{profile.rank_points} pts</span>
            <span>{progress.remaining} to {progress.next.name}</span>
          </div>
          <div
            className="mt-2 h-[3px] overflow-hidden rounded-full bg-white/8"
            role="progressbar"
            aria-label={`Progress to ${progress.next.name}`}
            aria-valuenow={Math.round(progress.ratio * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full rounded-full bg-gradient-to-r from-gold-deep to-gold-soft" style={{ width: `${progress.ratio * 100}%` }} />
          </div>
        </div>
      )}

      <dl className="glass grid grid-cols-3 divide-x divide-white/6 rounded-2xl py-4 text-center">
        {[
          ["Win rate", `${rate}%`],
          ["Wins", profile.wins],
          ["Battles", profile.battles],
        ].map(([k, v]) => (
          <div key={k as string}>
            <dt className="text-[10px] uppercase tracking-[0.2em] text-smoke">{k}</dt>
            <dd className="display mt-1 text-2xl">{v}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h2 className="display mb-4 text-2xl">Showcase</h2>
        <div className="grid grid-cols-3 gap-3">
          {Array.from({ length: slots }).map((_, i) => (
            <div key={i} className="grid aspect-[3/4] place-items-center rounded-2xl border border-dashed border-gold/20 text-[10px] uppercase tracking-[0.2em] text-smoke">
              Empty
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="display mb-4 text-2xl">Collection</h2>
        <p className="glass rounded-2xl p-5 text-sm text-mist">
          {own ? "Win battles to earn chests. Perfumes you unlock appear here." : "No perfumes collected yet."}
        </p>
      </section>
    </div>
  );
}
