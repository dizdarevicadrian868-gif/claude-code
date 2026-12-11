export const revalidate = 3600;

import Link from "next/link";
import { getPerfumes } from "@/lib/perfumes/catalog";
import { PerfumeCard } from "@/components/cards/PerfumeCard";
import { Bottle } from "@/components/bottle/Bottle";
import { RarityBadge } from "@/components/ui/rarity";
import { SectionTitle } from "@/components/ui/PageHeader";
import { Wordmark } from "@/components/ui/Wordmark";
import { BATTLE } from "@/config/game";

function dailyPair<T>(items: T[]): [T, T] | null {
  if (items.length < 2) return null;
  const day = Math.floor(Date.now() / 86_400_000);
  const a = (day * 7919) % items.length;
  const b = (a + 1 + ((day * 104729) % (items.length - 1))) % items.length;
  return [items[a], items[b]];
}

export default async function HomePage() {
  const perfumes = await getPerfumes();
  const pair = dailyPair(perfumes);
  const featured = [...perfumes].sort((x, y) => y.elo - x.elo).slice(0, 8);

  return (
    <div className="space-y-12">
      <header className="flex items-center justify-between pt-2">
        <Wordmark />
        <Link href="/profile" className="text-[11px] uppercase tracking-[0.2em] text-mist hover:text-ivory">
          Sign in
        </Link>
      </header>

      <section>
        <p className="eyebrow">Today</p>
        <h1 className="display mt-3 text-[2.75rem]">
          Find the scent <br />
          <span className="italic text-gold-grad">that wears the crown.</span>
        </h1>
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
        <Link href="/battle" className="glass flex items-center gap-4 rounded-3xl p-5">
          <ChestGlyph />
          <div className="flex-1">
            <p className="display text-xl">Open a chest</p>
            <p className="mt-1 text-xs leading-relaxed text-mist">
              Win {BATTLE.winsPerChest} battles to earn a free chest. Up to {BATTLE.maxChestsPerDay} a day.
            </p>
          </div>
          <span className="text-gold" aria-hidden>→</span>
        </Link>
      </section>

      <section>
        <SectionTitle>Highest rated</SectionTitle>
        <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-2 snap-x">
          {featured.map((p) => (
            <div key={p.slug} className="snap-start">
              <PerfumeCard perfume={p} size="sm" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function ChestGlyph() {
  return (
    <svg viewBox="0 0 48 48" width="52" height="52" aria-hidden className="shrink-0">
      <defs>
        <linearGradient id="chestg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9d7ae" />
          <stop offset="1" stopColor="#7d6438" />
        </linearGradient>
      </defs>
      <path d="M8 20c0-7 7-11 16-11s16 4 16 11z" fill="none" stroke="url(#chestg)" strokeWidth="1.4" />
      <rect x="8" y="20" width="32" height="19" rx="2" fill="rgba(201,169,110,0.08)" stroke="url(#chestg)" strokeWidth="1.4" />
      <rect x="21" y="17" width="6" height="8" rx="1" fill="url(#chestg)" />
    </svg>
  );
}
