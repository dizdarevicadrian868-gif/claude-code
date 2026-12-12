import { percentages } from "@/lib/game/battle";
import type { SlimPerfume } from "@/lib/perfumes/slim";
import { duelLabel, roundName } from "./bracket";
import { CUP } from "@/config/cup";

/** A cup_duels row as stored. Vote totals are private until the duel closes. */
export type CupDuelRow = {
  id: number;
  cup_id: number;
  round: number;
  slot: number;
  perfume_a_id: number | null;
  perfume_b_id: number | null;
  opens_at: string;
  closes_at: string;
  winner_id: number | null;
  votes_a: number;
  votes_b: number;
  status: "scheduled" | "open" | "closed";
};

export type CupSide = { perfume: SlimPerfume; seed: number } | null;

/** What the browser gets for a duel. No counts or percentages while it is open. */
export type CupDuelView = {
  id: number;
  round: number;
  slot: number;
  label: string;
  roundName: string;
  opensAt: string;
  closesAt: string;
  status: "scheduled" | "open" | "closed";
  a: CupSide;
  b: CupSide;
  /** Who feeds an empty side, e.g. "Winner of Duel 3". */
  pendingA: string | null;
  pendingB: string | null;
  /** Only once closed. */
  result: { pctA: number; pctB: number; total: number; winner: "a" | "b" } | null;
  /** The signed-in player's own pick, never anyone else's. */
  myPick: "a" | "b" | null;
};

/**
 * Turns a stored duel into what may be shown. Vote totals and the winner are left out
 * unless the duel has closed, so nobody can follow the crowd while voting is open.
 */
export function toDuelView(
  row: CupDuelRow,
  side: (perfumeId: number | null) => CupSide,
  myPick: "a" | "b" | null,
): CupDuelView {
  const closed = row.status === "closed";
  const split = closed ? percentages(row.votes_a, row.votes_b) : null;
  const feeder = (slot: number) => (row.round > 1 ? `Winner of ${duelLabel(row.round - 1, slot)}` : null);
  return {
    id: row.id,
    round: row.round,
    slot: row.slot,
    label: duelLabel(row.round, row.slot),
    roundName: roundName(row.round),
    opensAt: row.opens_at,
    closesAt: row.closes_at,
    status: row.status,
    a: side(row.perfume_a_id),
    b: side(row.perfume_b_id),
    pendingA: row.perfume_a_id == null ? feeder(row.slot * 2 - 1) : null,
    pendingB: row.perfume_b_id == null ? feeder(row.slot * 2) : null,
    result:
      closed && split && row.winner_id != null
        ? {
            pctA: split.a,
            pctB: split.b,
            total: row.votes_a + row.votes_b,
            winner: row.winner_id === row.perfume_a_id ? "a" : "b",
          }
        : null,
    myPick,
  };
}

/** The round being played on a given day of the cup week (0 = Monday). */
export function roundOnDay(day: number): number {
  for (const r of CUP.rounds) if (CUP.schedule[r.round].includes(day)) return r.round;
  return CUP.rounds.length;
}
