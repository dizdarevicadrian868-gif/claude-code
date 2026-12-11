import { rankFor, rankProgress, winRate } from "@/lib/game/ranks";
import { SHOWCASE_SLOTS } from "@/config/game";
import { Crown } from "@/components/ui/Wordmark";
import type { Profile } from "@/lib/game/types";
import type { CollectionItem } from "@/lib/game/collection";
import { CollectionGrid, CollectionTile } from "@/components/collection/CollectionGrid";
import Link from "next/link";
import { frameColor, themeGradient } from "@/lib/premium/cosmetics";
import { ScentChip } from "@/components/ui/ScentIcon";
import type { DetailedStats } from "@/lib/premium/stats";

export function ProfileView({
  profile,
  own,
  collection = [],
  poolSize = 0,
  premium = false,
  stats = null,
}: {
  profile: Profile;
  own?: boolean;
  collection?: CollectionItem[];
  poolSize?: number;
  /** Cosmetics only. Never changes anything in the game. */
  premium?: boolean;
  stats?: DetailedStats | null;
}) {
  const showcaseIds = (profile.showcase ?? []).map(Number);
  const pinned = showcaseIds
    .map((id) => collection.find((c) => c.id === id))
    .filter((x): x is CollectionItem => !!x)
    .slice(0, premium ? SHOWCASE_SLOTS.premium : SHOWCASE_SLOTS.free);
  const rank = rankFor(profile.rank_points);
  const progress = rankProgress(profile.rank_points);
  const rate = Math.round(winRate(profile.wins, profile.battles) * 100);
  const slots = premium ? SHOWCASE_SLOTS.premium : SHOWCASE_SLOTS.free;
  const ring = premium ? frameColor(profile.frame) : null;
  const theme = premium ? themeGradient(profile.theme) : null;

  return (
    <div className="space-y-10">
      <header className="-mx-5 rounded-b-[2rem] px-5 pb-2 pt-6 text-center" style={theme ? { background: theme } : undefined}>
        <div
          className="mx-auto grid h-24 w-24 place-items-center rounded-full border border-gold/40 bg-ink-2 text-gold shadow-[0_0_40px_-10px_rgba(201,169,110,0.6)]"
          style={ring ? { boxShadow: `0 0 0 3px ${ring}, 0 0 40px -6px ${ring}` } : undefined}
        >
          <span className="display text-4xl uppercase">{profile.username.slice(0, 1)}</span>
        </div>
        <h1 className="display mt-5 flex items-center justify-center gap-2 text-4xl">
          {profile.username}
          {premium && (
            <span className="text-gold" title="Patron (Premium)">
              <Crown size={16} />
              <span className="sr-only">Patron</span>
            </span>
          )}
        </h1>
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
          ["XP", profile.xp],
        ].map(([k, v]) => (
          <div key={k as string}>
            <dt className="text-[10px] uppercase tracking-[0.2em] text-smoke">{k}</dt>
            <dd className="display mt-1 text-2xl">{v}</dd>
          </div>
        ))}
      </dl>

      {stats && (
        <section aria-labelledby="stats" className="glass rounded-2xl p-5">
          <h2 id="stats" className="eyebrow mb-4 flex items-center gap-1.5">
            <Crown size={11} /> Detailed stats
          </h2>
          {stats.votes === 0 ? (
            <p className="text-sm text-mist">Battle a few times to see your stats.</p>
          ) : (
            <dl className="grid grid-cols-3 gap-3 text-center">
              <div>
                <dt className="text-[10px] uppercase tracking-[0.16em] text-smoke">Crowd read</dt>
                <dd className="display mt-1 text-2xl">
                  {stats.crowdVotes ? `${Math.round((stats.crowdWins / stats.crowdVotes) * 100)}%` : "–"}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.16em] text-smoke">Best streak</dt>
                <dd className="display mt-1 text-2xl">{stats.bestStreak}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.16em] text-smoke">Votes</dt>
                <dd className="display mt-1 text-2xl">{stats.votes}</dd>
              </div>
            </dl>
          )}
          {stats.topFamilies.length > 0 && (
            <div className="mt-4 border-t border-white/6 pt-4">
              <p className="mb-2 text-[10px] uppercase tracking-[0.16em] text-smoke">You vote most for</p>
              <p className="flex flex-wrap gap-x-4 gap-y-1">
                {stats.topFamilies.map((f) => (
                  <ScentChip key={f.tag} tag={f.tag} />
                ))}
              </p>
            </div>
          )}
          <p className="mt-4 text-[10px] text-smoke">
            Rating-decided battles: {stats.ratingVotes ? `${Math.round((stats.ratingWins / stats.ratingVotes) * 100)}% won` : "none yet"}
          </p>
        </section>
      )}

      <section aria-labelledby="showcase">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 id="showcase" className="display text-2xl">Showcase</h2>
          {own && !premium && (
            <Link href="/premium" className="text-[11px] text-mist hover:text-gold">
              {SHOWCASE_SLOTS.premium} slots with Premium
            </Link>
          )}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {Array.from({ length: slots }).map((_, i) =>
            pinned[i] ? (
              <CollectionTile key={pinned[i].id} item={pinned[i]} />
            ) : (
              <div
                key={i}
                className="grid aspect-[3/4] place-items-center rounded-2xl border border-dashed border-gold/20 px-2 text-center text-[10px] uppercase tracking-[0.2em] text-smoke"
              >
                {own && collection.length ? "Pin below" : "Empty"}
              </div>
            ),
          )}
        </div>
      </section>

      <section id="collection" aria-labelledby="collection-title" className="scroll-mt-6">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 id="collection-title" className="display text-2xl">Collection</h2>
          {poolSize > 0 && (
            <span className="text-[11px] text-mist">
              {collection.length} of {poolSize}
            </span>
          )}
        </div>
        {collection.length ? (
          <CollectionGrid items={collection} showcase={showcaseIds} editable={!!own} />
        ) : (
          <p className="glass rounded-2xl p-5 text-sm text-mist">
            {own ? (
              <>
                Win battles to earn chests. Perfumes you unlock appear here.{" "}
                <Link href="/battle" className="text-gold underline-offset-4 hover:underline">Go to battle</Link>
              </>
            ) : (
              "No perfumes collected yet."
            )}
          </p>
        )}
      </section>
    </div>
  );
}
