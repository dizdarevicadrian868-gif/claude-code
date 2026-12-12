import { rankFor, rankProgress, winRate } from "@/lib/game/ranks";
import { SHOWCASE_SLOTS } from "@/config/game";
import { Crown } from "@/components/ui/Wordmark";
import type { Profile } from "@/lib/game/types";
import type { CollectionItem } from "@/lib/game/collection";
import { CollectionGrid } from "@/components/collection/CollectionGrid";
import { Showcase } from "./Showcase";
import { ShareProfile } from "./ShareProfile";
import Link from "next/link";
import { themeGradient } from "@/lib/premium/cosmetics";
import { FramedAvatar } from "@/components/shop/Frame";
import { GoldCoin } from "@/components/shop/GoldCoin";
import { ScentChip } from "@/components/ui/ScentIcon";
import type { DetailedStats } from "@/lib/premium/stats";
import type { PremiumOffer } from "@/config/premium";

export function ProfileView({
  profile,
  own,
  collection = [],
  poolSize = 0,
  premium = false,
  offer = null,
  crownVoter = 0,
  stats = null,
  frame = null,
  gold = null,
}: {
  profile: Profile;
  own?: boolean;
  collection?: CollectionItem[];
  poolSize?: number;
  /** Cosmetics only. Never changes anything in the game. */
  premium?: boolean;
  /** For the owner without Premium: what the Premium popup offers. */
  offer?: PremiumOffer | null;
  /** Weeks this player earned the Crown Cup "Crown Voter" badge. */
  crownVoter?: number;
  stats?: DetailedStats | null;
  /** The Shop frame this player wears (looks only). */
  frame?: string | null;
  /** The owner's Gold balance; null on other players' profiles. */
  gold?: number | null;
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
  const theme = premium ? themeGradient(profile.theme) : null;

  return (
    <div className="space-y-10">
      <header className="-mx-5 rounded-b-[2rem] px-5 pb-1 pt-6" style={theme ? { background: theme } : undefined}>
        <div className="flex items-center justify-between">
          <p className="eyebrow">Profile</p>
          {profile.is_public && <ShareProfile username={profile.username} />}
        </div>
        <div className="mt-4 flex items-center gap-4">
          <FramedAvatar
            name={profile.username}
            frame={frame}
            size={84}
            className={frame ? "-m-1.5" : "rounded-full shadow-[0_0_30px_-8px_rgba(201,169,110,0.6)]"}
          />
          <div className="min-w-0">
            <h1 className="display truncate text-[2.4rem] leading-none italic">{profile.username}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-ivory">
              <span className="flex items-center gap-1.5">
                <span className="text-gold">
                  <Crown size={14} />
                </span>
                {rank.name}
              </span>
              {premium && (
                <span className="rounded-full border border-gold/60 px-2.5 py-0.5 text-[10px] tracking-[0.16em] text-gold">Premium</span>
              )}
              {crownVoter > 0 && (
                <span
                  className="flex items-center gap-1 rounded-full border border-[#E8C98A]/50 px-2.5 py-0.5 text-[10px] tracking-[0.16em] text-[#E8C98A]"
                  title={`Voted on most days of ${crownVoter} Crown Cup week${crownVoter === 1 ? "" : "s"}`}
                >
                  <Crown size={10} /> Crown Voter{crownVoter > 1 ? ` ×${crownVoter}` : ""}
                </span>
              )}
            </p>
          </div>
        </div>
        {own && !profile.is_public && <p className="mt-3 text-[11px] text-smoke">Private profile, only you can see it</p>}
        {own && gold !== null && (
          <div className="mt-4 flex items-center gap-2">
            <Link
              href="/shop"
              className="flex h-9 items-center gap-1.5 rounded-full border border-[#C9A96E]/45 bg-[#C9A96E]/[0.07] px-3 text-sm font-medium text-[#E8C98A]"
              aria-label={`${gold.toLocaleString("en-US")} Gold. Open the Shop`}
            >
              <GoldCoin size={16} />
              <span className="tabular-nums">{gold.toLocaleString("en-US")}</span>
            </Link>
            <Link href="/shop" className="flex h-9 items-center gap-1.5 rounded-full border border-white/10 px-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-ivory hover:border-[#C9A96E]/50">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                <path d="M5 8h14l-1 12H6z" strokeLinejoin="round" />
                <path d="M9 8V6a3 3 0 0 1 6 0v2" />
              </svg>
              Shop
            </Link>
          </div>
        )}
      </header>

      {progress && (
        <div className="!mt-6">
          <div className="flex justify-between text-[11px]">
            <span className="font-semibold text-ivory">{profile.rank_points} pts</span>
            <span className="text-mist">
              {progress.remaining} to {progress.next.name}
            </span>
          </div>
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/8"
            role="progressbar"
            aria-label={`Progress to ${progress.next.name}`}
            aria-valuenow={Math.round(progress.ratio * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full rounded-full bg-gradient-to-r from-gold-deep via-gold to-gold-soft" style={{ width: `${progress.ratio * 100}%` }} />
          </div>
        </div>
      )}

      <dl className="!mt-6 grid grid-cols-3 divide-x divide-white/8 border-y border-white/8 py-4 text-center">
        {[
          ["Win rate", `${rate}%`],
          ["Wins", profile.wins],
          ["Battles", profile.battles],
        ].map(([k, v]) => (
          <div key={k as string} className="flex flex-col-reverse">
            <dt className="mt-1 text-[10px] uppercase tracking-[0.2em] text-mist">{k}</dt>
            <dd className="display text-3xl">{v}</dd>
          </div>
        ))}
      </dl>

      <Showcase pinned={pinned} slots={slots} maxSlots={SHOWCASE_SLOTS.premium} own={!!own} premium={premium} offer={offer} />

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
