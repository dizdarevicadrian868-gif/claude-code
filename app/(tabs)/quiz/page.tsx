import { QuizFlow } from "@/components/quiz/QuizFlow";
import { getSessionUser } from "@/lib/supabase/server";

export const metadata = { title: "Scent DNA quiz" };
export const dynamic = "force-dynamic";

export default async function QuizPage() {
  const { db, user } = await getSessionUser();
  let username: string | undefined;
  if (db && user) {
    const { data } = await db.from("profiles").select("username").eq("id", user.id).maybeSingle();
    username = data?.username ?? undefined;
  }
  return <QuizFlow signedIn={Boolean(user && username)} username={username} />;
}
