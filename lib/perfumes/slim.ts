import type { Perfume } from "./catalog";

/** The fields client components need. Keeps the payload small. */
export type SlimPerfume = Pick<
  Perfume,
  "slug" | "name" | "house" | "rarity" | "family_tags" | "price_usd" | "dupe_info" | "gender" | "elo" | "is_estimated"
>;

export function slim(p: Perfume): SlimPerfume {
  const { slug, name, house, rarity, family_tags, price_usd, dupe_info, gender, elo, is_estimated } = p;
  return { slug, name, house, rarity, family_tags, price_usd, dupe_info, gender, elo, is_estimated };
}
