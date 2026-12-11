import { QuizFlow } from "@/components/quiz/QuizFlow";
import { getPerfumes } from "@/lib/perfumes/catalog";
import { slim } from "@/lib/perfumes/slim";
import { getSessionUser } from "@/lib/supabase/server";

export const metadata = { title: "Scent DNA quiz" };
export const dynamic = "force-dynamic";

export default async function QuizPage() {
  const [perfumes, { db, user }] = await Promise.all([getPerfumes(), getSessionUser()]);
  let username: string | undefined;
  if (db && user) {
    const { data } = await db.from("profiles").select("username").eq("id", user.id).maybeSingle();
    username = data?.username ?? undefined;
  }
  return <QuizFlow perfumes={perfumes.map(slim)} signedIn={Boolean(user && username)} username={username} />;
}
