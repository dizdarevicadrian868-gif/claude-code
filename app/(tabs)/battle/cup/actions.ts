"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { getSessionUser, supabaseAdmin } from "@/lib/supabase/server";
import { CUP_XP_PER_VOTE } from "@/config/cup";
import { cupNow, devTools, DEV_CLOCK_COOKIE, syncCup } from "@/lib/cup/server";
import { addDays, localDate, startOfDay, weekStartOf } from "@/lib/cup/time";

export type CupVoteResult = { ok: true; choice: "a" | "b"; xp: number } | { ok: false; error: string; code?: "auth" | "closed" | "already_voted" };

/**
 * One vote on a Crown Cup duel. The server decides who is voting (from the session), checks
 * the duel is open and stores the vote with the totals in one transaction. A vote is final.
 * Gives CUP_XP_PER_VOTE XP; no rank points, wins or chest progress.
 */
export async function castCupVote(duelId: number, choice: "a" | "b"): Promise<CupVoteResult> {
  const { db, user } = await getSessionUser();
  if (!db || !user) return { ok: false, error: "Sign in to vote.", code: "auth" };
  if (!Number.isSafeInteger(duelId) || (choice !== "a" && choice !== "b")) return { ok: false, error: "Invalid vote." };

  // Bring the cup up to date first, so a duel that has just closed can't take a late vote.
  const admin = await syncCup(await cupNow());
  const { error } = await admin.rpc("cup_vote", { p_uid: user.id, p_duel: duelId, p_choice: choice, p_xp: CUP_XP_PER_VOTE });
  if (error) {
    const code = error.hint === "already_voted" ? "already_voted" : error.hint === "closed" ? "closed" : undefined;
    return { ok: false, error: error.message, code };
  }
  revalidatePath("/battle/cup");
  revalidatePath("/");
  return { ok: true, choice, xp: CUP_XP_PER_VOTE };
}

// ---------------------------------------------------------------- development only

/** Moves the cup's clock (a cookie read only in development). */
export async function devMoveClock(step: "hour" | "midnight" | "week" | "reset") {
  if (!devTools()) return;
  const store = await cookies();
  if (step === "reset") {
    store.delete(DEV_CLOCK_COOKIE);
  } else {
    const now = await cupNow();
    const next =
      step === "hour"
        ? new Date(now.getTime() + 3_600_000)
        : step === "midnight"
          ? startOfDay(addDays(localDate(now), 1))
          : startOfDay(addDays(weekStartOf(now), 7));
    store.set(DEV_CLOCK_COOKIE, next.toISOString(), { path: "/", sameSite: "lax", httpOnly: true });
  }
  revalidatePath("/battle/cup");
}

/** Adds made-up vote totals to today's open duels (no player votes are created). */
export async function devFillVotes() {
  if (!devTools()) return;
  const admin = supabaseAdmin();
  await syncCup(await cupNow());
  const { data } = await admin.from("cup_duels").select("id, votes_a, votes_b").eq("status", "open");
  for (const d of data ?? []) {
    await admin
      .from("cup_duels")
      .update({ votes_a: d.votes_a + Math.floor(Math.random() * 60), votes_b: d.votes_b + Math.floor(Math.random() * 60) })
      .eq("id", d.id);
  }
  revalidatePath("/battle/cup");
}
