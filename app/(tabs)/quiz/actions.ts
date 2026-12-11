"use server";
import { getSessionUser } from "@/lib/supabase/server";
import { decodeScores } from "@/lib/quiz/families";

export async function saveQuizResult(encoded: string, topSlugs: string[]): Promise<{ saved: boolean }> {
  const scores = decodeScores(encoded);
  if (!scores) return { saved: false };
  const { db, user } = await getSessionUser();
  if (!db || !user) return { saved: false };
  const { error } = await db.from("quiz_results").upsert({
    user_id: user.id,
    scores,
    top_slugs: topSlugs.slice(0, 3).map(String),
    updated_at: new Date().toISOString(),
  });
  return { saved: !error };
}
