import { emptyScores, perfumeVector, cosine, rankMatches, type Scores } from "./families";

type P = {
  slug: string;
  name: string;
  house: string;
  family_tags: string[];
  price_usd: number | null;
  dupe_info: string | null;
  gender: string;
  elo: number;
};

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

function mentions(text: string | null, name: string) {
  if (!text || name.length < 3) return false;
  return norm(text).includes(norm(name));
}

/**
 * Dupe finder. "Listed" = the Dupe-info column links the two perfumes (in either direction).
 * "Similar" = same scent profile at a lower price, which is NOT a dupe claim.
 */
export function findDupes<T extends P>(target: T, all: T[]) {
  const cheaper = all.filter(
    (p) => p.slug !== target.slug && p.price_usd != null && target.price_usd != null && p.price_usd < target.price_usd,
  );
  const listed = cheaper.filter((p) => mentions(p.dupe_info, target.name) || mentions(target.dupe_info, p.name));
  const listedSlugs = new Set(listed.map((p) => p.slug));
  const tv = perfumeVector(target.family_tags);
  const similar = cheaper
    .filter((p) => !listedSlugs.has(p.slug))
    .map((p) => ({ ...p, score: cosine(tv, perfumeVector(p.family_tags)) }))
    .filter((p) => p.score >= 0.75)
    .sort((a, b) => b.score - a.score || (a.price_usd ?? 0) - (b.price_usd ?? 0))
    .slice(0, 4);
  return { listed: listed.sort((a, b) => (a.price_usd ?? 0) - (b.price_usd ?? 0)), similar };
}

export const OCCASIONS = {
  date: {
    label: "Date",
    blurb: "Warm, close and memorable.",
    profile: { amber: 3, sweet: 2.5, woody: 2, floral: 2, spicy: 1 },
  },
  school: {
    label: "School",
    blurb: "Clean and light. Nobody in class gets a headache.",
    profile: { fresh: 3, citrus: 2.5, green: 2, aquatic: 1.5, floral: 1 },
    avoid: ["oud", "leather", "smoky"],
  },
  party: {
    label: "Party",
    blurb: "Bold, playful, and it lasts all night.",
    profile: { sweet: 3, fruity: 2.5, spicy: 2, amber: 2 },
  },
  training: {
    label: "Training",
    blurb: "Fresh and airy, it won't feel heavy when you sweat.",
    profile: { aquatic: 3, citrus: 3, fresh: 3, green: 1.5 },
    avoid: ["vanilla", "gourmand", "oud", "amber", "leather", "smoky"],
  },
} as const;
export type Occasion = keyof typeof OCCASIONS;

function toScores(partial: Partial<Scores>): Scores {
  return { ...emptyScores(), ...partial };
}

export function forOccasion<T extends P>(occasion: Occasion, all: T[], n = 6) {
  const o = OCCASIONS[occasion];
  const avoid: readonly string[] = "avoid" in o ? o.avoid : [];
  return rankMatches(toScores(o.profile), all, n, (p) => !p.family_tags.some((t) => avoid.includes(t)));
}

export const GIFT_VIBES = {
  fresh: { label: "Fresh & clean", profile: { fresh: 3, citrus: 2, aquatic: 2 } },
  floral: { label: "Floral & soft", profile: { floral: 3, fruity: 1.5, sweet: 1 } },
  warm: { label: "Warm & cosy", profile: { amber: 3, sweet: 2, woody: 1.5 } },
  sweet: { label: "Sweet & playful", profile: { sweet: 3, fruity: 2 } },
  woody: { label: "Woody & classic", profile: { woody: 3, spicy: 1.5, green: 1 } },
} as const;
export type GiftVibe = keyof typeof GIFT_VIBES;

export function giftIdeas<T extends P>(
  opts: { vibe: GiftVibe; maxPrice: number; style: "any" | "masculine" | "feminine" },
  all: T[],
  n = 6,
) {
  return rankMatches(toScores(GIFT_VIBES[opts.vibe].profile), all, n, (p) => {
    if (p.price_usd == null || p.price_usd > opts.maxPrice) return false;
    if (opts.style === "any") return true;
    return p.gender === opts.style || p.gender === "unisex";
  });
}
