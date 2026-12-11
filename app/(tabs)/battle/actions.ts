"use server";
import { createHash } from "node:crypto";
import { getSessionUser } from "@/lib/supabase/server";
import { getPerfumes, type Perfume } from "@/lib/perfumes/catalog";
import { slim, type SlimPerfume } from "@/lib/perfumes/slim";
import type { Side } from "@/lib/game/battle";

/** A duel as the player sees it. `left`/`right` are display sides; `swap` maps them back to a/b. */
export type DuelView = { id: number; left: SlimPerfume; right: SlimPerfume; swap: boolean };

export type Stats = {
  rank_points: number;
  wins: number;
  battles: number;
  chest_wins: number;
  chests_available: number;
  chests_today: number;
};

export type VoteResult =
  | {
      ok: true;
      won: boolean;
      decidedBy: "crowd" | "elo";
      /** The display side the crowd (or the ratings) favoured; null when nothing separated them. */
      favoured: "left" | "right" | null;
      /** Percent for the left and right perfume, your vote included. */
      votesLeft: number;
      votesRight: number;
      points: number;
      chestEarned: boolean;
      stats: Stats;
      next: DuelView | null;
    }
  | { ok: false; error: string; code?: "rate_limited" | "stale" | "auth" };

async function byId() {
  const all = await getPerfumes();
  return new Map<string, Perfume>(all.map((p) => [String(p.id), p]));
}

/** Which perfume shows on the left is fixed per player and duel, so the lower id isn't always on the left. */
function swapFor(duelId: number, userId: string) {
  return createHash("sha256").update(`${duelId}:${userId}`).digest()[0] % 2 === 1;
}

export async function loadDuel(): Promise<{ duel: DuelView | null; error?: string }> {
  const { db, user } = await getSessionUser();
  if (!db || !user) return { duel: null, error: "Sign in to battle." };
  const { data, error } = await db.rpc("next_duel");
  if (error || !data?.[0]) return { duel: null, error: error?.message ?? "No battle available." };
  const row = data[0] as { duel_id: number; a_id: number; b_id: number };
  const map = await byId();
  const a = map.get(String(row.a_id));
  const b = map.get(String(row.b_id));
  if (!a || !b) return { duel: null, error: "That battle's perfumes are not available yet. Try again shortly." };
  const swap = swapFor(row.duel_id, user.id);
  return { duel: { id: row.duel_id, left: slim(swap ? b : a), right: slim(swap ? a : b), swap } };
}

export async function vote(duelId: number, side: "left" | "right"): Promise<VoteResult> {
  const { db, user } = await getSessionUser();
  if (!db || !user) return { ok: false, error: "Sign in to vote.", code: "auth" };
  if (!Number.isSafeInteger(duelId) || (side !== "left" && side !== "right")) return { ok: false, error: "Invalid vote." };

  const swap = swapFor(duelId, user.id);
  const pick: Side = (side === "left") !== swap ? "a" : "b";

  const { data, error } = await db.rpc("cast_vote", { p_duel: duelId, p_pick: pick });
  if (error) {
    const code = error.hint === "rate_limited" ? "rate_limited" : error.hint === "stale_duel" ? "stale" : undefined;
    return { ok: false, error: error.message, code };
  }
  const r = data as {
    won: boolean;
    decided_by: "crowd" | "elo";
    favoured: Side | null;
    votes_a: number;
    votes_b: number;
    points: number;
    chest_earned: boolean;
  } & Stats;

  const next = await loadDuel();
  return {
    ok: true,
    won: r.won,
    decidedBy: r.decided_by,
    favoured: r.favoured === null ? null : (r.favoured === "a") !== swap ? "left" : "right",
    votesLeft: swap ? r.votes_b : r.votes_a,
    votesRight: swap ? r.votes_a : r.votes_b,
    points: r.points,
    chestEarned: r.chest_earned,
    stats: {
      rank_points: r.rank_points,
      wins: r.wins,
      battles: r.battles,
      chest_wins: r.chest_wins,
      chests_available: r.chests_available,
      chests_today: r.chests_today,
    },
    next: next.duel,
  };
}

/** Current totals for a duel, for the live percentages. Returned in display order. */
export async function duelTotals(duelId: number): Promise<{ left: number; right: number } | null> {
  const { db, user } = await getSessionUser();
  if (!db || !user || !Number.isSafeInteger(duelId)) return null;
  const { data } = await db.from("duels").select("votes_a, votes_b").eq("id", duelId).maybeSingle();
  if (!data) return null;
  const swap = swapFor(duelId, user.id);
  return swap ? { left: data.votes_b, right: data.votes_a } : { left: data.votes_a, right: data.votes_b };
}
