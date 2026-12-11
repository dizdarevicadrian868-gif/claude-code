import { RANKS } from "@/config/game";

export type Rank = (typeof RANKS)[number];

/** Highest rank whose threshold the points have reached. Negative input counts as 0. */
export function rankFor(points: number): Rank {
  const p = Math.max(0, Math.floor(points));
  let current: Rank = RANKS[0];
  for (const r of RANKS) if (p >= r.minPoints) current = r;
  return current;
}

/** Progress toward the next rank, 0..1. Returns null at the top rank. */
export function rankProgress(points: number): { next: Rank; ratio: number; remaining: number } | null {
  const cur = rankFor(points);
  const idx = RANKS.findIndex((r) => r.id === cur.id);
  const next = RANKS[idx + 1];
  if (!next) return null;
  const p = Math.max(0, points);
  return {
    next,
    ratio: (p - cur.minPoints) / (next.minPoints - cur.minPoints),
    remaining: next.minPoints - p,
  };
}

export function winRate(wins: number, battles: number): number {
  return battles > 0 ? wins / battles : 0;
}
