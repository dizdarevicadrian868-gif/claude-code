import { QuizFlow } from "@/components/quiz/QuizFlow";
import { getSessionUser } from "@/lib/supabase/server";
import { equippedFor } from "@/lib/shop/server";

export const metadata = { title: "Scent DNA quiz" };
export const dynamic = "force-dynamic";

export default async function QuizPage() {
  const { db, user } = await getSessionUser();
  let username: string | undefined;
  let cardDesign: string | null = null;
  if (db && user) {
    const [{ data }, equipped] = await Promise.all([
      db.from("profiles").select("username").eq("id", user.id).maybeSingle(),
      equippedFor(db, user.id),
    ]);
    username = data?.username ?? undefined;
    cardDesign = equipped.card;
  }
  return <QuizFlow signedIn={Boolean(user && username)} username={username} cardDesign={cardDesign} />;
}
