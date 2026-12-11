import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getPerfumes } from "@/lib/perfumes/catalog";

export type DetailedStats = {
  votes: number;
  crowdVotes: number;
  crowdWins: number;
  ratingVotes: number;
  ratingWins: number;
  topFamilies: { tag: string; count: number }[];
  bestStreak: number;
};

/** Premium statistics from your own votes. Read-only: they change nothing in the game. */
export async function getDetailedStats(db: SupabaseClient, userId: string): Promise<DetailedStats> {
  const { data } = await db
    .from("votes")
    .select("pick, won, decided_by, created_at, duels(a_id, b_id)")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1000);
  const rows = (data ?? []) as unknown as {
    pick: "a" | "b";
    won: boolean;
    decided_by: "crowd" | "elo";
    duels: { a_id: number; b_id: number } | null;
  }[];
  const byId = new Map((await getPerfumes()).map((p) => [String(p.id), p]));
  const fam = new Map<string, number>();
  let streak = 0;
  let best = 0;
  const s = { crowdVotes: 0, crowdWins: 0, ratingVotes: 0, ratingWins: 0 };
  for (const v of rows) {
    if (v.decided_by === "crowd") {
      s.crowdVotes++;
      if (v.won) s.crowdWins++;
    } else {
      s.ratingVotes++;
      if (v.won) s.ratingWins++;
    }
    streak = v.won ? streak + 1 : 0;
    best = Math.max(best, streak);
    const pid = v.duels ? (v.pick === "a" ? v.duels.a_id : v.duels.b_id) : null;
    for (const t of (pid != null && byId.get(String(pid))?.family_tags) || []) fam.set(t, (fam.get(t) ?? 0) + 1);
  }
  return {
    votes: rows.length,
    ...s,
    bestStreak: best,
    topFamilies: [...fam.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([tag, count]) => ({ tag, count })),
  };
}
