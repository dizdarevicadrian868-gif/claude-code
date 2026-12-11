"use server";
import { getSessionUser } from "@/lib/supabase/server";
import { decodeScores, rankMatches } from "@/lib/quiz/families";
import { getPerfumes } from "@/lib/perfumes/catalog";
import { slim, type SlimPerfume } from "@/lib/perfumes/slim";

export type Match = SlimPerfume & { score: number };

/** Top matches for a scent DNA, computed on the server so the phone never downloads the catalogue. */
export async function getMatches(encoded: string): Promise<Match[]> {
  const scores = decodeScores(encoded);
  if (!scores) return [];
  return rankMatches(scores, await getPerfumes(), 3).map((p) => ({ ...slim(p), score: p.score }));
}

/** Saves the result for a signed-in user. Matches are recomputed here, never trusted from the client. */
export async function saveQuizResult(encoded: string): Promise<{ saved: boolean }> {
  const scores = decodeScores(encoded);
  if (!scores) return { saved: false };
  const { db, user } = await getSessionUser();
  if (!db || !user) return { saved: false };
  const top = rankMatches(scores, await getPerfumes(), 3).map((p) => p.slug);
  const { error } = await db.from("quiz_results").upsert({
    user_id: user.id,
    scores,
    top_slugs: top,
    updated_at: new Date().toISOString(),
  });
  return { saved: !error };
}
