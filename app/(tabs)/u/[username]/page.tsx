import { notFound } from "next/navigation";
import { ProfileView } from "@/components/profile/ProfileView";
import { supabaseServer } from "@/lib/supabase/server";
import type { Profile } from "@/lib/game/types";
import { chestPoolSize, getCollection } from "@/lib/game/collection";
import { isPremiumUser } from "@/lib/premium/status";
import { crownVoterWeeks } from "@/lib/cup/server";
import { equippedFor } from "@/lib/shop/server";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }) {
  return { title: decodeURIComponent((await params).username) };
}

/** Public profile. RLS only returns it if it is public (or your own). */
export default async function PublicProfile({ params }: { params: Promise<{ username: string }> }) {
  const username = decodeURIComponent((await params).username);
  const db = await supabaseServer();
  if (!db) notFound();
  const { data } = await db
    .from("profiles")
    .select("id, username, rank_points, xp, wins, battles, is_public, showcase, theme, frame, badge")
    .eq("username", username)
    .maybeSingle<Profile>();
  if (!data) notFound();
  const [collection, poolSize, premium, crownVoter, look] = await Promise.all([
    getCollection(db, data.id),
    chestPoolSize(),
    isPremiumUser(db, data.id),
    crownVoterWeeks(db, data.id),
    equippedFor(db, data.id),
  ]);
  return (
    <ProfileView profile={data} collection={collection} poolSize={poolSize} premium={premium} crownVoter={crownVoter} frame={look.frame} />
  );
}
