import { RARITIES, RARITY_PRICE_FLOORS, type Rarity } from "@/config/game";

export const SCENT_TAGS = [
  "fresh", "spicy", "sweet", "woody", "floral", "citrus", "aquatic", "amber",
  "fruity", "green", "leather", "powdery", "musky", "smoky", "aromatic",
  "gourmand", "vanilla", "oud",
] as const;
export type ScentTag = (typeof SCENT_TAGS)[number];

/** Norwegian (and English) scent words -> English tags. Matched on word stems. */
const FAMILY_MAP: [RegExp, ScentTag[]][] = [
  [/^(frisk|fresh|ren|clean)/, ["fresh"]],
  [/^(krydr|spic|pepper)/, ["spicy"]],
  [/^(søt|sot|sweet)/, ["sweet"]],
  [/^(tre|wood|sandel|seder|ceder|vetiver)/, ["woody"]],
  [/^(blomst|floral|flower|rose|jasmin)/, ["floral"]],
  [/^(sitrus|citrus|sitron|bergamott)/, ["citrus"]],
  [/^(akvati|aquat|marin|vann|hav|ozon)/, ["aquatic"]],
  [/^(ambra|amber|orienta|harpiks|resin|balsam)/, ["amber"]],
  [/^(frukt|fruit)/, ["fruity"]],
  [/^(grønn|gronn|green|urte)/, ["green"]],
  [/^(lær|laer|leather|skinn)/, ["leather"]],
  [/^(pudder|pudr|powder|iris)/, ["powdery"]],
  [/^(musk|moskus)/, ["musky"]],
  [/^(røyk|royk|smok|tobakk|tobacco)/, ["smoky"]],
  [/^(aromat|fougère|fougere|lavendel|lavender)/, ["aromatic"]],
  [/^(gourmand|kaffe|sjokolade|karamell)/, ["gourmand", "sweet"]],
  [/^(vanilj|vanill)/, ["vanilla", "sweet"]],
  [/^(oud|agar)/, ["oud", "woody"]],
];

export function familyToTags(raw: string): ScentTag[] {
  const words = raw.toLowerCase().split(/[\s/,&+\-–()]+|\bog\b|\band\b/).filter(Boolean);
  const tags = new Set<ScentTag>();
  for (const w of words) {
    for (const [re, t] of FAMILY_MAP) if (re.test(w)) t.forEach((x) => tags.add(x));
  }
  return [...tags];
}

/** "~150", "120-150", "$1 200", "ca. 95" -> number (range = midpoint). */
export function parsePrice(raw: string): number | null {
  const nums = (raw ?? "")
    .replace(/(\d)[\s.](?=\d{3}\b)/g, "$1")
    .replace(",", ".")
    .match(/\d+(\.\d+)?/g)
    ?.map(Number);
  if (!nums?.length) return null;
  const v = nums.length >= 2 ? (nums[0] + nums[1]) / 2 : nums[0];
  return Math.round(v * 100) / 100;
}

const RARITY_WORDS: [RegExp, Rarity][] = [
  [/legend/, "legendary"],
  [/epi[cks]/, "epic"],
  [/(rare|sjelden)/, "rare"],
  [/(common|vanlig)/, "common"],
];

export function rarityFromPrice(price: number | null): Rarity {
  if (price == null) return "common";
  let r: Rarity = "common";
  for (const k of RARITIES) if (price >= RARITY_PRICE_FLOORS[k]) r = k;
  return r;
}

export function parseRarity(raw: string, price: number | null): Rarity {
  const s = (raw ?? "").toLowerCase();
  for (const [re, r] of RARITY_WORDS) if (re.test(s)) return r;
  return rarityFromPrice(price);
}

export function parseGender(raw: string): "masculine" | "feminine" | "unisex" {
  const s = (raw ?? "").toLowerCase();
  const m = /(mask|herre|men|male|maskulin)/.test(s);
  const f = /(fem|dame|women|female)/.test(s);
  if (m && !f) return "masculine";
  if (f && !m) return "feminine";
  return "unisex";
}

/** Starting Elo: higher for rarer, pricier perfumes so early duels have a sensible favorite. */
export function seedElo(rarity: Rarity | null, price: number | null, popularity = 0): number {
  // Unpriced perfumes start mid-table, nudged by how well known they are.
  if (!rarity) return Math.round(1200 + Math.min(100, Math.log10(Math.max(popularity, 1)) * 25));
  const base = { common: 1150, rare: 1225, epic: 1300, legendary: 1375 }[rarity];
  const priceBonus = price ? Math.min(75, Math.log10(Math.max(price, 1)) * 25) : 0;
  return Math.round(base + priceBonus);
}

export function slugify(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export type PerfumeSource = "own" | "dataset" | "sample";

export type PerfumeRow = {
  slug: string;
  name: string;
  house: string;
  /** Null when we have no reliable price: such perfumes can't drop from chests. */
  rarity: Rarity | null;
  /** True only when the rarity comes from a real price (own CSV or a matched retail price). */
  chest_eligible: boolean;
  /** How well known the perfume is (rating count in the dataset). Used for ordering, never for rarity. */
  popularity: number;
  source: PerfumeSource;
  price_usd: number | null;
  family_raw: string;
  family_tags: ScentTag[];
  gender: "masculine" | "feminine" | "unisex";
  dupe_info: string | null;
  price_basis: string | null;
  is_estimated: boolean;
  elo: number;
  image_url: string | null;
  image_credit: string | null;
  image_license: string | null;
  image_source?: string | null;
};

/** Finds a CSV column even if the header text varies slightly. */
function col(rec: Record<string, string>, ...prefixes: string[]): string {
  const key = Object.keys(rec).find((k) =>
    prefixes.some((p) => k.trim().toLowerCase().startsWith(p.toLowerCase())),
  );
  return key ? (rec[key] ?? "").trim() : "";
}

export function normalizeRecord(rec: Record<string, string>): PerfumeRow | null {
  const name = col(rec, "Navn");
  const house = col(rec, "Hus");
  if (!name) return null;
  const price = parsePrice(col(rec, "Pris"));
  const rarity = parseRarity(col(rec, "Rarity"), price);
  const family_raw = col(rec, "Duftfamilie");
  const price_basis = col(rec, "Prisgrunnlag") || null;
  return {
    slug: slugify(`${house} ${name}`),
    name,
    house,
    rarity,
    price_usd: price,
    family_raw,
    family_tags: familyToTags(family_raw),
    chest_eligible: true,
    popularity: 0,
    source: "own",
    gender: parseGender(col(rec, "Kjønn", "Kjonn")),
    dupe_info: col(rec, "Dupe") || null,
    price_basis,
    is_estimated: /^\s*estimat/i.test(price_basis ?? ""),
    elo: seedElo(rarity, price),
    ...imageFields(rec),
  };
}

/**
 * Optional image columns (Bilde / Image, Bildelisens / Image license, Bildekreditt / Image credit).
 * An image without a recorded license is dropped: we only show images we are allowed to use.
 */
function imageFields(rec: Record<string, string>) {
  const url = col(rec, "Bilde", "Image URL", "image_url", "Image").trim();
  const license = col(rec, "Bildelisens", "Image license", "image_license").trim();
  const credit = col(rec, "Bildekreditt", "Image credit", "image_credit").trim();
  const okShape = /^(\/perfumes\/[a-z0-9-]+\.(webp|png|jpe?g)|https:\/\/.+)$/.test(url);
  if (!url || !license || !okShape) return { image_url: null, image_credit: null, image_license: null };
  return { image_url: url, image_credit: credit || null, image_license: license };
}
