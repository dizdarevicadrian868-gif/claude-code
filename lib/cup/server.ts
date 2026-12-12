import "server-only";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CUP, CUP_BONUS_MIN_DAYS, CUP_WEEK_BONUS_XP } from "@/config/cup";
import { getPerfumes, type Perfume } from "@/lib/perfumes/catalog";
import { slim } from "@/lib/perfumes/slim";
import { supabaseAdmin } from "@/lib/supabase/server";
import manualLineups from "@/data/cup-lineups.json";
import { buildSchedule } from "./bracket";
import { manualLineup, pickLineup } from "./lineup";
import { addDays, isoWeek, localDate, weekday, weekStartOf } from "./time";
import { toDuelView, type CupDuelRow, type CupDuelView, type CupSide } from "./view";

/** Development only: a cookie that moves the cup's clock (see the dev panel on the cup page). */
export const DEV_CLOCK_COOKIE = "sc-dev-clock";
export const devTools = () => process.env.NODE_ENV === "development";

/** The cup's clock: the real time, or in development the time set with the dev panel. */
export async function cupNow(): Promise<Date> {
  if (devTools()) {
    const v = (await cookies()).get(DEV_CLOCK_COOKIE)?.value;
    const t = v ? new Date(v) : null;
    if (t && !Number.isNaN(t.getTime())) return t;
  }
  return new Date();
}

type Admin = SupabaseClient;

/** Creates the cup for the week containing `now` if it does not exist yet. Safe to call often. */
export async function ensureCup(db: Admin, now: Date): Promise<number> {
  const week = weekStartOf(now);
  const { data: existing } = await db.from("cups").select("id").eq("week_start", week).maybeSingle<{ id: number }>();
  if (existing) return existing.id;

  const perfumes = await getPerfumes();
  const { data: recentCups } = await db
    .from("cups")
    .select("id")
    .lt("week_start", week)
    .order("week_start", { ascending: false })
    .limit(CUP.lineup.noRepeatCups);
  const ids = (recentCups ?? []).map((c: { id: number }) => c.id);
  const { data: recentEntries } = ids.length
    ? await db.from("cup_entries").select("perfume_id").in("cup_id", ids)
    : { data: [] as { perfume_id: number }[] };

  let lineup: Perfume[] | null = null;
  const manual = (manualLineups as Record<string, unknown>)[week];
  if (manual !== undefined) {
    const m = manualLineup(manual, perfumes);
    if ("lineup" in m) lineup = m.lineup;
    else console.warn(`data/cup-lineups.json for ${week} ignored: ${m.error}`);
  }
  lineup ??= pickLineup(perfumes, week, (recentEntries ?? []).map((e: { perfume_id: number }) => e.perfume_id));

  const seedOf = (seed: number) => lineup![seed - 1].id;
  const duels = buildSchedule(week).map((d) => ({
    round: d.round,
    slot: d.slot,
    a: d.seedA ? seedOf(d.seedA) : null,
    b: d.seedB ? seedOf(d.seedB) : null,
    opens_at: d.opensAt.toISOString(),
    closes_at: d.closesAt.toISOString(),
  }));
  const { data, error } = await db.rpc("cup_create", {
    p_week: week,
    p_entries: lineup.map((p, i) => ({ perfume_id: p.id, seed: i + 1 })),
    p_duels: duels,
  });
  if (error) throw new Error(`Could not create the Crown Cup: ${error.message}`);
  return data as number;
}

/** Closes finished duels, moves winners on, opens today's duels, finishes the cup. Idempotent. */
export async function advanceCups(db: Admin, now: Date) {
  const { error } = await db.rpc("cup_advance", {
    p_now: now.toISOString(),
    p_bonus_xp: CUP_WEEK_BONUS_XP,
    p_min_days: CUP_BONUS_MIN_DAYS,
    p_tz: CUP.timeZone,
  });
  if (error) throw new Error(`Could not advance the Crown Cup: ${error.message}`);
}

/** Make sure this week's cup exists and is up to date. Called on reads and by the scheduled job. */
export async function syncCup(now: Date) {
  const db = supabaseAdmin();
  await ensureCup(db, now);
  await advanceCups(db, now);
  return db;
}

export type CupSummary = {
  id: number;
  weekStart: string;
  week: number;
  status: "running" | "finished";
};

export type Champion = {
  cupId: number;
  weekStart: string;
  week: number;
  perfume: CupSide & object;
  pct: number;
  runnerUp: CupSide;
  runnerUpPct: number;
};

export type CupState = {
  now: string;
  /** Day of the cup week, 0 = Monday. */
  today: number;
  cup: CupSummary;
  duels: CupDuelView[];
  todays: CupDuelView[];
  votedToday: number;
  /** Last week's champion (shown from Monday 00:00), if any. */
  champion: Champion | null;
  signedIn: boolean;
};

type CupRow = { id: number; week_start: string; status: "running" | "finished"; champion_id: number | null };

async function lookups(db: Admin, cupIds: number[]) {
  const all = await getPerfumes();
  const byId = new Map(all.map((p) => [String(p.id), p]));
  const { data: entries } = await db.from("cup_entries").select("cup_id, perfume_id, seed").in("cup_id", cupIds);
  const seeds = new Map((entries ?? []).map((e: { cup_id: number; perfume_id: number; seed: number }) => [`${e.cup_id}:${e.perfume_id}`, e.seed]));
  return (cupId: number) =>
    (id: number | null): CupSide => {
      const p = id == null ? null : byId.get(String(id));
      return p ? { perfume: slim(p), seed: seeds.get(`${cupId}:${id}`) ?? 0 } : null;
    };
}

/** The final of a finished cup as a champion card. */
async function championOf(db: Admin, cup: CupRow): Promise<Champion | null> {
  if (cup.status !== "finished") return null;
  const { data: f } = await db.from("cup_duels").select("*").eq("cup_id", cup.id).eq("round", 4).maybeSingle<CupDuelRow>();
  if (!f) return null;
  const side = (await lookups(db, [cup.id]))(cup.id);
  const v = toDuelView(f, side, null);
  if (!v.result) return null;
  const w = v.result.winner;
  const champ = w === "a" ? v.a : v.b;
  if (!champ) return null;
  return {
    cupId: cup.id,
    weekStart: cup.week_start,
    week: isoWeek(cup.week_start),
    perfume: champ,
    pct: w === "a" ? v.result.pctA : v.result.pctB,
    runnerUp: w === "a" ? v.b : v.a,
    runnerUpPct: w === "a" ? v.result.pctB : v.result.pctA,
  };
}

/** Everything the cup screens need, for the given player (or a guest). */
export async function getCupState(userId: string | null): Promise<CupState> {
  const now = await cupNow();
  const db = await syncCup(now);
  const week = weekStartOf(now);

  const { data: cups } = await db
    .from("cups")
    .select("id, week_start, status, champion_id")
    .in("week_start", [week, addDays(week, -7)])
    .returns<CupRow[]>();
  const cup = cups?.find((c) => c.week_start === week);
  if (!cup) throw new Error("The Crown Cup is not available");
  const prev = cups?.find((c) => c.week_start !== week) ?? null;

  const [{ data: rows }, sideFor] = await Promise.all([
    db.from("cup_duels").select("*").eq("cup_id", cup.id).order("round").order("slot").returns<CupDuelRow[]>(),
    lookups(db, [cup.id]),
  ]);
  const picks = new Map<number, "a" | "b">();
  if (userId && rows?.length) {
    const { data: mine } = await db
      .from("cup_votes")
      .select("duel_id, choice")
      .eq("user_id", userId)
      .in(
        "duel_id",
        rows.map((r) => r.id),
      );
    for (const v of mine ?? []) picks.set(v.duel_id, v.choice);
  }
  const side = sideFor(cup.id);
  const duels = (rows ?? []).map((r) => toDuelView(r, side, picks.get(r.id) ?? null));
  const today = weekday(localDate(now));
  const todays = duels.filter((d) => d.status === "open");

  return {
    now: now.toISOString(),
    today,
    cup: { id: cup.id, weekStart: cup.week_start, week: isoWeek(cup.week_start), status: cup.status },
    duels,
    todays,
    votedToday: todays.filter((d) => d.myPick).length,
    champion: prev ? await championOf(db, prev) : null,
    signedIn: Boolean(userId),
  };
}

/** Past champions, newest first, for the Hall of Fame. */
export async function getHallOfFame(): Promise<Champion[]> {
  const now = await cupNow();
  const db = await syncCup(now);
  const { data: cups } = await db
    .from("cups")
    .select("id, week_start, status, champion_id")
    .eq("status", "finished")
    .order("week_start", { ascending: false })
    .limit(104)
    .returns<CupRow[]>();
  const out: Champion[] = [];
  for (const c of cups ?? []) {
    const ch = await championOf(db, c);
    if (ch) out.push(ch);
  }
  return out;
}

/** How many weeks this player earned the "Crown Voter" badge (RLS: own or public profiles). */
export async function crownVoterWeeks(db: SupabaseClient, userId: string): Promise<number> {
  const { count } = await db.from("cup_rewards").select("cup_id", { count: "exact", head: true }).eq("user_id", userId);
  return count ?? 0;
}
