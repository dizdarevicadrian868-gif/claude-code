import { ShopView } from "@/components/shop/ShopView";
import { SAMPLE_CARD, type CardSample } from "@/components/shop/CardPreview";
import { getSessionUser } from "@/lib/supabase/server";
import { getShopSnapshot } from "@/lib/shop/server";
import { memberItemFor } from "@/lib/shop/rules";
import { getSubscription } from "@/lib/premium/status";
import { devTools } from "@/lib/cup/server";
import { archetype, topAxes, type Scores } from "@/lib/quiz/families";

export const metadata = { title: "Shop" };
export const dynamic = "force-dynamic";

/**
 * The Shop: frames and card designs for Gold. Anyone can look; buying needs an account.
 * Reached from the profile (Shop button and Gold chip), not from the tab bar.
 */
export default async function ShopPage() {
  const { db, user } = await getSessionUser();
  let username = "Guest";
  let snap = { gold: 0, owned: [] as string[], equipped: { frame: null as string | null, card: null as string | null } };
  let premium = false;
  let sample: CardSample = SAMPLE_CARD;
  let signedIn = false;

  if (db && user) {
    const [{ data: profile }, s, sub, { data: quiz }] = await Promise.all([
      db.from("profiles").select("username").eq("id", user.id).maybeSingle<{ username: string }>(),
      getShopSnapshot(db, user.id),
      getSubscription(db, user.id),
      db.from("quiz_results").select("scores").eq("user_id", user.id).maybeSingle<{ scores: Scores }>(),
    ]);
    if (profile) {
      signedIn = true;
      username = profile.username;
      snap = s;
      premium = sub.premium;
      if (quiz?.scores) {
        const notes = topAxes(quiz.scores, 3).map((axis) => ({ axis, value: quiz.scores[axis] }));
        if (notes.length) sample = { title: archetype(quiz.scores), notes, pct: SAMPLE_CARD.pct };
      }
    }
  }

  return (
    <ShopView
      signedIn={signedIn}
      username={username}
      gold={snap.gold}
      premium={premium}
      owned={snap.owned}
      equipped={snap.equipped}
      memberItemId={memberItemFor(new Date())?.id ?? null}
      sample={sample}
      dev={devTools()}
    />
  );
}
