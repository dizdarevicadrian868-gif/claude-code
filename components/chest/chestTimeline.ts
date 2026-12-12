import type { Rarity } from "@/config/game";

/**
 * Timings and visuals for the chest-opening sequence, one entry per rarity (all times in ms).
 * The result is already decided by the server before any of this plays; these values only
 * control how it is revealed. Colours here are for the animation only: the rarity pill and
 * the rest of the app keep their own rarity colours.
 */
export type ChestTiming = {
  shake: number;
  open: number;
  stripes: number;
  mist: number;
  reveal: number;
  /** Stripe colour, count and width (px). */
  color: string;
  stripeCount: number;
  stripeWidth: number;
  /** Epic stripes pulse (2 per second, under the 3 per second photosensitivity limit). */
  pulse: boolean;
  /** Legendary: one soft flash, a small screen shake and gold sparkles. */
  flash: boolean;
  /** Peak opacity of the scent mist (common is thin). */
  mistOpacity: number;
  /** Time the bottle takes to rise into place in the reveal. */
  rise: number;
  crown: boolean;
  goldDust: boolean;
};

export const CHEST_TIMINGS: Record<Rarity, ChestTiming> = {
  common: {
    shake: 1000, open: 350, stripes: 650, mist: 800, reveal: 700,
    color: "#B8BCC4", stripeCount: 3, stripeWidth: 4, pulse: false, flash: false,
    mistOpacity: 0.32, rise: 600, crown: false, goldDust: false,
  },
  rare: {
    shake: 1100, open: 400, stripes: 850, mist: 1150, reveal: 1000,
    color: "#5B8DEF", stripeCount: 5, stripeWidth: 6, pulse: false, flash: false,
    mistOpacity: 0.48, rise: 800, crown: false, goldDust: false,
  },
  epic: {
    shake: 1200, open: 400, stripes: 1000, mist: 1500, reveal: 1400,
    color: "#A66BE6", stripeCount: 7, stripeWidth: 8, pulse: true, flash: false,
    mistOpacity: 0.58, rise: 1000, crown: false, goldDust: false,
  },
  legendary: {
    shake: 1400, open: 450, stripes: 1300, mist: 2000, reveal: 1850,
    color: "#E8C98A", stripeCount: 11, stripeWidth: 14, pulse: false, flash: true,
    mistOpacity: 0.66, rise: 1500, crown: true, goldDust: true,
  },
};

/** Reduced motion: a calm glow in the rarity colour, then a crossfade. Under 1 second. */
export const REDUCED_TIMING = { glow: 350, fade: 450 } as const;

export type Phase = "idle" | "shaking" | "opening" | "stripes" | "mist" | "reveal" | "done";

/**
 * When each phase starts, relative to the start of the sequence. `from` skips the earlier
 * phases (the Premium welcome gift has no chest, so it starts at the stripes).
 */
export function phaseStarts(t: ChestTiming, from: "shaking" | "stripes" = "shaking"): [Exclude<Phase, "idle">, number][] {
  const all = allStarts(t);
  const offset = all.find(([p]) => p === from)![1];
  return all.filter(([, at]) => at >= offset).map(([p, at]) => [p, at - offset]);
}

function allStarts(t: ChestTiming): [Exclude<Phase, "idle">, number][] {
  const opening = t.shake;
  const stripes = opening + t.open;
  const mist = stripes + t.stripes;
  const reveal = mist + t.mist;
  const done = reveal + t.reveal;
  return [
    ["shaking", 0],
    ["opening", opening],
    ["stripes", stripes],
    ["mist", mist],
    ["reveal", reveal],
    ["done", done],
  ];
}

export const totalDuration = (t: ChestTiming) => t.shake + t.open + t.stripes + t.mist + t.reveal;
