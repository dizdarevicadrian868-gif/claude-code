import { describe, expect, it } from "vitest";
import { escapeLike, fold, searchPerfumes } from "@/lib/perfumes/search";

const P = [
  { name: "Sauvage", house: "Dior", popularity: 900 },
  { name: "Sauvage Elixir", house: "Dior", popularity: 500 },
  { name: "Eau Sauvage", house: "Dior", popularity: 300 },
  { name: "Terre d'Hermès", house: "Hermès", popularity: 700 },
  { name: "Aventus", house: "Creed", popularity: 800 },
];

describe("searchPerfumes", () => {
  it("puts the exact name first, then prefixes, then other matches", () => {
    expect(searchPerfumes(P, "sauvage").map((p) => p.name)).toEqual(["Sauvage", "Sauvage Elixir", "Eau Sauvage"]);
  });
  it("ignores accents and case", () => {
    expect(searchPerfumes(P, "HERMES")[0].name).toBe("Terre d'Hermès");
    expect(fold("Hermès")).toBe("hermes");
  });
  it("needs every word, in name or house", () => {
    expect(searchPerfumes(P, "dior elixir").map((p) => p.name)).toEqual(["Sauvage Elixir"]);
    expect(searchPerfumes(P, "creed sauvage")).toEqual([]);
  });
  it("ignores one-letter queries and respects the limit", () => {
    expect(searchPerfumes(P, "s")).toEqual([]);
    expect(searchPerfumes(P, "dior", 2)).toHaveLength(2);
  });
  it("escapes LIKE wildcards", () => {
    expect(escapeLike("a_b%c\\")).toBe("a\\_b\\%c\\\\");
  });
});
