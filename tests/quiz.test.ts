import { describe, expect, it } from "vitest";
import { QUESTIONS, scoreAnswers } from "@/lib/quiz/questions";
import { AXES, decodeScores, encodeScores, rankMatches } from "@/lib/quiz/families";
import { findDupes, forOccasion, giftIdeas } from "@/lib/quiz/finders";

const p = (slug: string, tags: string[], price: number, extra: Record<string, unknown> = {}) => ({
  slug, name: slug, house: "H", family_tags: tags, price_usd: price, dupe_info: null as string | null,
  gender: "unisex", elo: 1200, ...extra,
});

describe("quiz scoring", () => {
  it("has 8-10 questions with 4 options each", () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(8);
    expect(QUESTIONS.length).toBeLessThanOrEqual(10);
    for (const q of QUESTIONS) expect(q.options).toHaveLength(4);
  });

  it("normalizes so the top family is 100", () => {
    const s = scoreAnswers(QUESTIONS.map(() => 0));
    expect(Math.max(...AXES.map((a) => s[a]))).toBe(100);
  });

  it("round-trips scores through the URL encoding and rejects bad input", () => {
    const s = scoreAnswers([1, 2, 3, 0, 1, 2, 3, 0, 1, 2]);
    expect(decodeScores(encodeScores(s))).toEqual(s);
    expect(decodeScores("1.2.3")).toBeNull();
    expect(decodeScores("999.0.0.0.0.0.0.0.0.0")).toBeNull();
  });

  it("matches a warm profile to amber perfumes before aquatic ones", () => {
    const warm = scoreAnswers(QUESTIONS.map((q) => q.options.findIndex((o) => "amber" in o.weights)).map((i) => Math.max(i, 0)));
    const [first] = rankMatches(warm, [p("sea", ["aquatic", "fresh"], 50), p("ember", ["amber", "woody"], 50)], 1);
    expect(first.slug).toBe("ember");
  });
});

describe("finders", () => {
  it("lists dupes from Dupe-info only when cheaper", () => {
    const pricey = p("Grand", ["amber"], 300);
    const cheap = p("Little", ["amber"], 40, { dupe_info: "Alternative to Grand" });
    const pricier = p("Huge", ["amber"], 500, { dupe_info: "Like Grand" });
    const r = findDupes(pricey, [pricey, cheap, pricier]);
    expect(r.listed.map((x) => x.slug)).toEqual(["Little"]);
  });

  it("keeps heavy scents out of training picks", () => {
    const list = forOccasion("training", [p("oud", ["oud", "fresh"], 50), p("sport", ["aquatic", "citrus"], 50)]);
    expect(list.map((x) => x.slug)).toEqual(["sport"]);
  });

  it("respects the gift budget and style", () => {
    const all = [p("a", ["fresh"], 30, { gender: "masculine" }), p("b", ["fresh"], 300), p("c", ["fresh"], 40, { gender: "feminine" })];
    expect(giftIdeas({ vibe: "fresh", maxPrice: 100, style: "feminine" }, all).map((x) => x.slug)).toEqual(["c"]);
  });
});

import { accordsToTags, rarityFromRealPrice, titleFromSlug } from "@/lib/perfumes/fra";

describe("dataset import", () => {
  it("uses the agreed price bands for rarity", () => {
    expect(rarityFromRealPrice(59.99)).toBe("common");
    expect(rarityFromRealPrice(60)).toBe("rare");
    expect(rarityFromRealPrice(129)).toBe("rare");
    expect(rarityFromRealPrice(130)).toBe("epic");
    expect(rarityFromRealPrice(249)).toBe("epic");
    expect(rarityFromRealPrice(250)).toBe("legendary");
  });

  it("turns dataset slugs into readable names", () => {
    expect(titleFromSlug("l-homme-de-la-nuit")).toBe("L'Homme de la Nuit");
    expect(titleFromSlug("acqua-di-gio")).toBe("Acqua di Gio");
  });

  it("maps accords to scent tags without duplicates", () => {
    expect(accordsToTags(["warm spicy", "amber", "vanilla"])).toEqual(["spicy", "amber", "vanilla"]);
  });
});
