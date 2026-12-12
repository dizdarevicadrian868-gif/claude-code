import Link from "next/link";
import { supabaseConfigured } from "@/lib/supabase/config";
import { getHallOfFame } from "@/lib/cup/server";
import { Crown } from "@/components/ui/Wordmark";
import { RarityBadge } from "@/components/ui/rarity";
import { CupBottle } from "@/components/cup/CupBottle";

export const metadata = { title: "Crown Cup Hall of Fame" };
export const dynamic = "force-dynamic";

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default async function HallOfFamePage() {
  const champions = supabaseConfigured ? await getHallOfFame() : [];
  return (
    <div className="space-y-8 pt-6">
      <div>
        <Link href="/battle/cup" className="text-[11px] uppercase tracking-[0.2em] text-mist hover:text-ivory">
          ← Crown Cup
        </Link>
        <header className="mt-5">
          <p className="eyebrow flex items-center gap-1.5">
            <Crown size={12} /> Crown Cup
          </p>
          <h1 className="display mt-2 text-[2.6rem] leading-none">
            Hall of <span className="italic text-gold-grad">Fame</span>
          </h1>
          <p className="mt-3 text-sm text-mist">Every week&rsquo;s champion, newest first.</p>
        </header>
      </div>

      {champions.length === 0 ? (
        <p className="glass rounded-2xl p-5 text-sm text-mist">No champions yet. The first one is crowned when this week&rsquo;s final closes on Sunday at midnight.</p>
      ) : (
        <ol className="space-y-3">
          {champions.map((c) => {
            const p = c.perfume.perfume;
            return (
              <li key={c.cupId} className="glass flex items-center gap-4 rounded-2xl p-3 pr-4">
                <span className="relative shrink-0" aria-hidden>
                  <span className="absolute -top-1 left-1/2 z-10 -translate-x-1/2 text-[#E8C98A]">
                    <Crown size={12} />
                  </span>
                  <CupBottle perfume={p} size={46} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] uppercase tracking-[0.2em] text-gold">
                    Week {c.week} · {dateFmt.format(new Date(`${c.weekStart}T00:00:00Z`))}
                  </span>
                  <Link href={`/p/${p.slug}`} className="display mt-0.5 block truncate text-xl leading-tight hover:text-gold">
                    {p.name}
                  </Link>
                  <span className="block truncate text-[11px] text-mist">{p.house}</span>
                  <RarityBadge rarity={p.rarity} className="mt-1.5" />
                </span>
                <span className="shrink-0 text-right">
                  <span className="display block text-2xl text-gold">{c.pct}%</span>
                  <span className="block text-[10px] uppercase tracking-[0.16em] text-smoke">in the final</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
