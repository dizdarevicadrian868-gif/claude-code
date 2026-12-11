import { describe, expect, it } from "vitest";
import { bottleFor } from "@/lib/bottles/catalog";

describe("bottleFor", () => {
  it("uses a perfume-specific outline when one is known", () => {
    expect(bottleFor({ house: "Mugler", name: "Alien" })?.s).toBe("faceted");
    expect(bottleFor({ house: "Jean Paul Gaultier", name: "Le Male" })?.s).toBe("hourglass");
  });

  it("matches the most specific rule first", () => {
    expect(bottleFor({ house: "Versace", name: "Crystal Noir" })).not.toEqual(
      bottleFor({ house: "Versace", name: "Bright Crystal" }),
    );
  });

  it("falls back to the house default, ignoring case and accents", () => {
    expect(bottleFor({ house: "CREED", name: "Some Unknown Scent" })?.s).toBe("cylinder");
  });

  it("returns null for unknown houses so the classic bottle is used", () => {
    expect(bottleFor({ house: "Nobody Parfums", name: "X" })).toBeNull();
  });
});

import { archetypeFor, noirBottle } from "@/lib/bottles/archetypes";

describe("noirBottle", () => {
  it("picks the archetype from the scent family", () => {
    expect(archetypeFor(["oud", "woody"])).toBe("amphora");
    expect(archetypeFor(["aquatic"])).toBe("drop");
    expect(archetypeFor(["floral"])).toBe("gem");
    expect(archetypeFor([])).toBe("monolith");
  });

  it("is stable per perfume but varies between perfumes", () => {
    expect(noirBottle("a", ["floral"])).toEqual(noirBottle("a", ["floral"]));
    const many = new Set(["a", "b", "c", "d", "e", "f"].map((s) => JSON.stringify(noirBottle(s, ["amber"]))));
    expect(many.size).toBeGreaterThan(3);
  });
});
