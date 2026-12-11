import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHEST_ODDS, DUPLICATE_XP, RARITIES } from "@/config/game";
import { cumulativeOdds, duplicateXp, rarityForRoll } from "@/lib/game/chest";

describe("chest odds", () => {
  it("are exactly 60 / 25 / 11 / 4 and sum to 100", () => {
    expect(CHEST_ODDS).toEqual({ common: 60, rare: 25, epic: 11, legendary: 4 });
    expect(Object.values(CHEST_ODDS).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it("map roll boundaries to the right rarity", () => {
    expect(rarityForRoll(0)).toBe("common");
    expect(rarityForRoll(0.5999)).toBe("common");
    expect(rarityForRoll(0.6)).toBe("rare");
    expect(rarityForRoll(0.8499)).toBe("rare");
    expect(rarityForRoll(0.85)).toBe("epic");
    expect(rarityForRoll(0.9599)).toBe("epic");
    expect(rarityForRoll(0.96)).toBe("legendary");
    expect(rarityForRoll(0.999999)).toBe("legendary");
    expect(rarityForRoll(1)).toBe("legendary");
    expect(rarityForRoll(-1)).toBe("common");
  });

  it("give each rarity exactly its share of an even grid of rolls", () => {
    const N = 100_000;
    const counts = Object.fromEntries(RARITIES.map((r) => [r, 0])) as Record<string, number>;
    for (let i = 0; i < N; i++) counts[rarityForRoll(i / N)]++;
    for (const r of RARITIES) expect(counts[r] / N).toBeCloseTo(CHEST_ODDS[r] / 100, 4);
  });

  it("land within tolerance over many random rolls", () => {
    const N = 200_000;
    const counts = Object.fromEntries(RARITIES.map((r) => [r, 0])) as Record<string, number>;
    for (let i = 0; i < N; i++) counts[rarityForRoll(Math.random())]++;
    for (const r of RARITIES) {
      const p = CHEST_ODDS[r] / 100;
      const sd = Math.sqrt((p * (1 - p)) / N);
      expect(Math.abs(counts[r] / N - p)).toBeLessThan(5 * sd);
    }
  });

  it("duplicates convert to more XP for rarer perfumes", () => {
    const xp = RARITIES.map(duplicateXp);
    for (let i = 1; i < xp.length; i++) expect(xp[i]).toBeGreaterThan(xp[i - 1]);
  });
});

describe("open_chest in the database matches config/game.ts", () => {
  const sql = readFileSync("supabase/migrations/0008_chests.sql", "utf8");

  it("uses the same cumulative thresholds", () => {
    const [c, r, e] = cumulativeOdds();
    expect(sql).toContain(`when roll < ${c.upTo} then 'common'`);
    expect(sql).toContain(`when roll < ${r.upTo} then 'rare'`);
    expect(sql).toContain(`when roll < ${e.upTo} then 'epic'`);
    expect(sql).toContain(`else 'legendary'`);
  });

  it("uses the same duplicate XP", () => {
    for (const r of RARITIES) expect(sql).toContain(`when '${r}' then ${DUPLICATE_XP[r]}`);
  });

  it("only drops chest-eligible perfumes and never reads premium status", () => {
    expect(sql).toContain("chest_eligible");
    expect(sql.toLowerCase()).not.toMatch(/subscription|is_premium/);
  });
});
