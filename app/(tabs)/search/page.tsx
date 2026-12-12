import Link from "next/link";
import { DupeSearch } from "@/components/quiz/DupeSearch";
import { PerfumeVisual } from "@/components/bottle/PerfumeVisual";
import { RarityBadge } from "@/components/ui/rarity";
import { Crown } from "@/components/ui/Wordmark";
import { getPerfumes } from "@/lib/perfumes/catalog";
import { escapeLike, searchPerfumes } from "@/lib/perfumes/search";
import { supabaseServer } from "@/lib/supabase/server";
import { rankFor } from "@/lib/game/ranks";
import { FramedAvatar } from "@/components/shop/Frame";
import { framesFor } from "@/lib/shop/server";

export const metadata = { title: "Search" };
export const dynamic = "force-dynamic";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").slice(0, 60);
  const perfumes = searchPerfumes(await getPerfumes(), q, 20);

  let players: { id: string; username: string; rank_points: number }[] = [];
  let frames: Record<string, string> = {};
  const term = q.trim();
  if (term.length >= 2) {
    const db = await supabaseServer();
    const { data } = db
      ? await db
          .from("profiles")
          .select("id, username, rank_points")
          .eq("is_public", true)
          .ilike("username", `%${escapeLike(term)}%`)
          .order("rank_points", { ascending: false })
          .limit(8)
      : { data: null };
    players = data ?? [];
    if (db) frames = await framesFor(db, players.map((p) => p.id));
  }

  return (
    <div>
      <header className="pt-4">
        <h1 className="display text-3xl">
          Search <span className="italic text-gold-grad">the house</span>
        </h1>
      </header>
      <DupeSearch initial={q} placeholder="Perfume, house or player" label="Search perfumes and players" />

      {term.length >= 2 && (
        <div className="mt-8 space-y-10">
          {players.length > 0 && (
            <section aria-labelledby="players">
              <h2 id="players" className="eyebrow mb-3">Players</h2>
              <ul className="space-y-2">
                {players.map((p) => (
                  <li key={p.username}>
                    <Link href={`/u/${encodeURIComponent(p.username)}`} className="glass flex items-center gap-3 rounded-2xl p-3">
                      <FramedAvatar name={p.username} frame={frames[p.id]} size={40} />
                      <span className="flex-1">
                        <span className="block text-sm">{p.username}</span>
                        <span className="flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] text-gold">
                          <Crown size={10} /> {rankFor(p.rank_points).name}
                        </span>
                      </span>
                      <span className="text-[11px] text-mist">{p.rank_points} pts</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="perfumes">
            <h2 id="perfumes" className="eyebrow mb-3">Perfumes</h2>
            {perfumes.length ? (
              <ul className="space-y-2">
                {perfumes.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/p/${p.slug}`} className="glass flex items-center gap-4 rounded-2xl p-3 pr-4">
                      <PerfumeVisual perfume={p} size={44} />
                      <span className="min-w-0 flex-1">
                        <span className="display block truncate text-xl leading-tight">{p.name}</span>
                        <span className="block truncate text-[11px] text-mist">{p.house}</span>
                      </span>
                      <RarityBadge rarity={p.rarity} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-mist">No perfumes match &ldquo;{term}&rdquo;.</p>
            )}
          </section>
        </div>
      )}
      {term.length < 2 && <p className="mt-6 text-center text-sm text-mist">Type at least two letters.</p>}
    </div>
  );
}
