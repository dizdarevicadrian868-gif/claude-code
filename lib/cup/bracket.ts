import { CUP } from "@/config/cup";
import { addDays, startOfDay } from "./time";

/** One duel of the cup as created: seeds are set only in the round of 16. */
export type DuelPlan = {
  round: number;
  slot: number;
  /** Day of the week the duel is open, 0 = Monday. */
  day: number;
  opensAt: Date;
  closesAt: Date;
  seedA: number | null;
  seedB: number | null;
};

/** The round-of-16 seeds, and for later rounds the two duels feeding this one. */
export function feedersOf(round: number, slot: number): { round: number; slot: number }[] {
  if (round <= 1) return [];
  return [
    { round: round - 1, slot: slot * 2 - 1 },
    { round: round - 1, slot: slot * 2 },
  ];
}

/** Where a duel's winner goes: the next round's duel and side. Null for the final. */
export function nextOf(round: number, slot: number): { round: number; slot: number; side: "a" | "b" } | null {
  if (round >= CUP.rounds.length) return null;
  return { round: round + 1, slot: Math.ceil(slot / 2), side: slot % 2 === 1 ? "a" : "b" };
}

/** All 15 duels for the week starting on `weekStart` (a Monday). Each is open its whole local day. */
export function buildSchedule(weekStart: string, tz: string = CUP.timeZone): DuelPlan[] {
  const out: DuelPlan[] = [];
  for (const r of CUP.rounds) {
    const days = CUP.schedule[r.round];
    for (let slot = 1; slot <= r.duels; slot++) {
      const day = days[slot - 1];
      const date = addDays(weekStart, day);
      const pair = r.round === 1 ? CUP.firstRound[slot - 1] : null;
      out.push({
        round: r.round,
        slot,
        day,
        opensAt: startOfDay(date, tz),
        closesAt: startOfDay(addDays(date, 1), tz),
        seedA: pair ? pair[0] : null,
        seedB: pair ? pair[1] : null,
      });
    }
  }
  return out;
}

export const roundName = (round: number) => CUP.rounds.find((r) => r.round === round)?.name ?? `Round ${round}`;

/** "Duel 3", "Quarterfinal 2", "Semifinal 1", "Final". */
export function duelLabel(round: number, slot: number) {
  if (round === 1) return `Duel ${slot}`;
  if (round === 2) return `Quarterfinal ${slot}`;
  if (round === 3) return `Semifinal ${slot}`;
  return "Final";
}
