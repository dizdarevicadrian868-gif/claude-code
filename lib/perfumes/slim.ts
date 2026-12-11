import type { Perfume } from "./catalog";

/** The fields client components need. Keeps the payload small. */
export type SlimPerfume = Pick<
  Perfume,
  "slug" | "image_url" | "image_credit" | "image_license" | "name" | "house" | "rarity" | "family_tags" | "price_usd" | "dupe_info" | "gender" | "elo" | "is_estimated"
>;

export function slim(p: Perfume): SlimPerfume {
  const { slug, name, house, rarity, family_tags, price_usd, dupe_info, gender, elo, is_estimated, image_url, image_credit, image_license } = p;
  return { slug, image_url, image_credit, image_license: image_license ?? null, name, house, rarity, family_tags, price_usd, dupe_info, gender, elo, is_estimated };
}
