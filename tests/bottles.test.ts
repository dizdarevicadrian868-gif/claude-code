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
