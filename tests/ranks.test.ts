import { describe, expect, it } from "vitest";
import { RANKS } from "@/config/game";
import { rankFor, rankProgress, winRate } from "@/lib/game/ranks";

describe("rankFor", () => {
  it("starts everyone at Novice", () => {
    expect(rankFor(0).name).toBe("Novice");
  });

  it("treats negative or fractional points safely", () => {
    expect(rankFor(-50).id).toBe("novice");
    expect(rankFor(99.9).id).toBe("novice");
  });

  it("promotes exactly at each threshold, not one point before", () => {
    for (const r of RANKS.slice(1)) {
      expect(rankFor(r.minPoints).id).toBe(r.id);
      expect(rankFor(r.minPoints - 1).id).not.toBe(r.id);
    }
  });

  it("caps at Maître Parfumeur", () => {
    expect(rankFor(10_000_000).name).toBe("Maître Parfumeur");
  });

  it("has strictly increasing thresholds starting at 0", () => {
    expect(RANKS[0].minPoints).toBe(0);
    for (let i = 1; i < RANKS.length; i++) expect(RANKS[i].minPoints).toBeGreaterThan(RANKS[i - 1].minPoints);
  });
});

describe("rankProgress", () => {
  it("reports progress toward the next rank", () => {
    const p = rankProgress(50)!;
    expect(p.next.id).toBe("enthusiast");
    expect(p.ratio).toBeCloseTo(0.5);
    expect(p.remaining).toBe(50);
  });

  it("returns null at the top rank", () => {
    expect(rankProgress(RANKS.at(-1)!.minPoints)).toBeNull();
  });
});

describe("winRate", () => {
  it("is 0 with no battles and a ratio otherwise", () => {
    expect(winRate(0, 0)).toBe(0);
    expect(winRate(3, 4)).toBe(0.75);
  });
});
