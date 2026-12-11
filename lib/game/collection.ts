import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getPerfumes } from "@/lib/perfumes/catalog";
import { RARITIES, type Rarity } from "@/config/game";

export type CollectionItem = {
  id: number;
  slug: string;
  name: string;
  house: string;
  rarity: Rarity | null;
  family_tags: string[];
  image_url: string | null;
  image_credit: string | null;
  image_license: string | null;
  copies: number;
};

const order = (r: Rarity | null) => (r ? RARITIES.indexOf(r) : -1);

/** A player's collection, rarest first. RLS decides whether the caller may see it. */
export async function getCollection(db: SupabaseClient, userId: string): Promise<CollectionItem[]> {
  const rows: { perfume_id: number; copies: number }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data } = await db
      .from("collection")
      .select("perfume_id, copies")
      .eq("user_id", userId)
      .range(from, from + 999);
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  if (!rows.length) return [];
  const byId = new Map((await getPerfumes()).map((p) => [String(p.id), p]));
  return rows
    .map((r): CollectionItem | null => {
      const p = byId.get(String(r.perfume_id));
      if (!p) return null;
      return {
        id: Number(p.id),
        slug: p.slug,
        name: p.name,
        house: p.house,
        rarity: p.rarity,
        family_tags: p.family_tags,
        image_url: p.image_url ?? null,
        image_credit: p.image_credit ?? null,
        image_license: p.image_license ?? null,
        copies: r.copies,
      };
    })
    .filter((x): x is CollectionItem => x !== null)
    .sort((a, b) => order(b.rarity) - order(a.rarity) || a.name.localeCompare(b.name));
}

export async function chestPoolSize() {
  return (await getPerfumes()).filter((p) => p.chest_eligible).length;
}
