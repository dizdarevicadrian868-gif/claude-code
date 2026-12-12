import { describe, expect, it } from "vitest";
import { CHEST_TIMINGS, REDUCED_TIMING, phaseStarts, totalDuration } from "@/components/chest/chestTimeline";

describe("chest timeline", () => {
  it("scales with rarity: about 3.5, 4.5, 5.5 and 7 seconds", () => {
    expect(totalDuration(CHEST_TIMINGS.common)).toBe(3500);
    expect(totalDuration(CHEST_TIMINGS.rare)).toBe(4500);
    expect(totalDuration(CHEST_TIMINGS.epic)).toBe(5500);
    expect(totalDuration(CHEST_TIMINGS.legendary)).toBe(7000);
  });
  it("runs the phases in order and ends with done", () => {
    for (const t of Object.values(CHEST_TIMINGS)) {
      const starts = phaseStarts(t);
      expect(starts.map(([p]) => p)).toEqual(["shaking", "opening", "stripes", "mist", "reveal", "done"]);
      for (let i = 1; i < starts.length; i++) expect(starts[i][1]).toBeGreaterThan(starts[i - 1][1]);
      expect(starts.at(-1)![1]).toBe(totalDuration(t));
    }
  });
  it("keeps reduced motion under one second", () => {
    expect(REDUCED_TIMING.glow + REDUCED_TIMING.fade).toBeLessThan(1000);
  });
  it("uses the requested stripe counts", () => {
    expect(CHEST_TIMINGS.common.stripeCount).toBe(3);
    expect(CHEST_TIMINGS.rare.stripeCount).toBe(5);
    expect(CHEST_TIMINGS.epic.stripeCount).toBe(7);
    expect(CHEST_TIMINGS.legendary.stripeCount).toBeGreaterThanOrEqual(9);
  });
});
