import Link from "next/link";
import { PerfumeVisual } from "@/components/bottle/PerfumeVisual";
import { RarityIcon, RARITY_META } from "@/components/ui/rarity";
import { Crown } from "@/components/ui/Wordmark";
import { getPerfumes } from "@/lib/perfumes/catalog";
import { getSessionUser } from "@/lib/supabase/server";
import { rankFor, winRate } from "@/lib/game/ranks";
import { FramedAvatar } from "@/components/shop/Frame";
import { framesFor } from "@/lib/shop/server";

export const metadata = { title: "Leaderboards" };
export const dynamic = "force-dynamic";

type Row = { id: string; username: string; rank_points: number; wins: number; battles: number };

export default async function TopPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const tab = (await searchParams).tab === "perfumes" ? "perfumes" : "players";
  return (
    <div>
      <header className="flex items-baseline justify-between pt-4">
        <h1 className="display text-3xl">
          The <span className="italic text-gold-grad">crown</span>
        </h1>
        <Link href="/search" className="text-[11px] uppercase tracking-[0.2em] text-mist hover:text-ivory">
          Search
        </Link>
      </header>

      <nav aria-label="Leaderboard" className="glass mt-6 grid grid-cols-2 rounded-full p-1 text-sm">
        {(["players", "perfumes"] as const).map((t) => (
          <Link
            key={t}
            href={t === "players" ? "/top" : "/top?tab=perfumes"}
            aria-current={tab === t ? "page" : undefined}
            className={`rounded-full py-2 text-center capitalize ${tab === t ? "bg-gold text-ink" : "text-mist"}`}
          >
            {t}
          </Link>
        ))}
      </nav>

      <div className="mt-6">{tab === "players" ? <Players /> : <Perfumes />}</div>
    </div>
  );
}

async function Players() {
  const { db, user } = await getSessionUser();
  if (!db) return <p className="glass rounded-2xl p-5 text-sm text-mist">Leaderboards need the database to be connected.</p>;

  const { data } = await db
    .from("profiles")
    .select("id, username, rank_points, wins, battles")
    .eq("is_public", true)
    .gt("battles", 0)
    .order("rank_points", { ascending: false })
    .order("wins", { ascending: false })
    .limit(50);
  const rows = (data ?? []) as Row[];
  const frames = await framesFor(db, rows.map((r) => r.id));

  let me: (Row & { place: number; is_public: boolean }) | null = null;
  if (user) {
    const { data: mine } = await db
      .from("profiles")
      .select("id, username, rank_points, wins, battles, is_public")
      .eq("id", user.id)
      .maybeSingle<Row & { is_public: boolean }>();
    if (mine) {
      const { count } = await db
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("is_public", true)
        .gt("rank_points", mine.rank_points);
      me = { ...mine, place: (count ?? 0) + 1 };
    }
  }

  return (
    <div>
      {me && (
        <div className="glass mb-5 flex items-center justify-between rounded-2xl border-gold/40 px-4 py-3">
          <span className="text-sm">
            {me.is_public ? <>You are <span className="text-gold">#{me.place}</span></> : "Your profile is private, so you are not listed"}
          </span>
          <span className="text-[11px] text-mist">{me.rank_points} pts</span>
        </div>
      )}
      {rows.length ? (
        <ol className="space-y-2">
          {rows.map((r, i) => (
            <li key={r.username}>
              <Link
                href={`/u/${encodeURIComponent(r.username)}`}
                className={`glass flex items-center gap-3 rounded-2xl px-4 py-3 ${me?.username === r.username ? "border-gold/50" : ""}`}
              >
                <Place n={i + 1} />
                <FramedAvatar name={r.username} frame={frames[r.id]} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{r.username}</span>
                  <span className="flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] text-gold">
                    <Crown size={10} /> {rankFor(r.rank_points).name}
                  </span>
                </span>
                <span className="text-right">
                  <span className="display block text-xl">{r.rank_points}</span>
                  <span className="block text-[10px] text-smoke">{Math.round(winRate(r.wins, r.battles) * 100)}% won</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className="glass rounded-2xl p-5 text-sm text-mist">
          No one has battled yet. <Link href="/battle" className="text-gold">Be the first.</Link>
        </p>
      )}
      <p className="mt-5 text-[11px] text-smoke">Only public profiles are listed. Premium has no effect on rank.</p>
    </div>
  );
}

async function Perfumes() {
  const top = [...(await getPerfumes())].sort((a, b) => b.elo - a.elo).slice(0, 50);
  return (
    <div>
      <ol className="space-y-2">
        {top.map((p, i) => (
          <li key={p.slug}>
            <Link href={`/p/${p.slug}`} className="glass flex items-center gap-3 rounded-2xl px-4 py-2.5">
              <Place n={i + 1} />
              <PerfumeVisual perfume={p} size={36} />
              <span className="min-w-0 flex-1">
                <span className="display block truncate text-lg leading-tight">{p.name}</span>
                <span className="flex items-center gap-1.5 truncate text-[11px] text-mist">
                  {p.rarity && (
                    <span className="inline-flex items-center gap-1" style={{ color: RARITY_META[p.rarity].color }}>
                      <RarityIcon rarity={p.rarity} size={9} />
                      <span className="sr-only">{RARITY_META[p.rarity].label}</span>
                    </span>
                  )}
                  {p.house}
                </span>
              </span>
              <span className="display text-xl">{p.elo}</span>
            </Link>
          </li>
        ))}
      </ol>
      <p className="mt-5 text-[11px] text-smoke">Ratings come from battle votes and refresh about once an hour.</p>
    </div>
  );
}

function Place({ n }: { n: number }) {
  return (
    <span className={`display w-7 shrink-0 text-center text-xl ${n <= 3 ? "text-gold" : "text-smoke"}`} aria-label={`Place ${n}`}>
      {n}
    </span>
  );
}
