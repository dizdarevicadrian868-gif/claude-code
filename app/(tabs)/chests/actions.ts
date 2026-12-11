"use server";
import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/supabase/server";
import { getPerfumes } from "@/lib/perfumes/catalog";
import type { Rarity } from "@/config/game";

/** What the reveal shows. Deliberately has no price: the chest reveals only the perfume. */
export type Reveal = {
  perfume: {
    slug: string;
    name: string;
    house: string;
    family_tags: string[];
    image_url: string | null;
    image_credit: string | null;
    image_license: string | null;
  };
  rarity: Rarity;
  duplicate: boolean;
  xpGained: number;
  chestsAvailable: number;
  collectionSize: number;
};

export type OpenResult = { ok: true; reveal: Reveal } | { ok: false; error: string };

export async function openChest(): Promise<OpenResult> {
  const { db, user } = await getSessionUser();
  if (!db || !user) return { ok: false, error: "Sign in to open chests." };

  const { data, error } = await db.rpc("open_chest");
  if (error) return { ok: false, error: error.message };
  const r = data as {
    perfume_id: number;
    rarity: Rarity;
    duplicate: boolean;
    xp_gained: number;
    chests_available: number;
    collection_size: number;
  };

  const p = (await getPerfumes()).find((x) => String(x.id) === String(r.perfume_id));
  if (!p) return { ok: false, error: "Your perfume was added, but could not be shown. Check your collection." };

  revalidatePath("/profile");
  return {
    ok: true,
    reveal: {
      perfume: {
        slug: p.slug,
        name: p.name,
        house: p.house,
        family_tags: p.family_tags,
        image_url: p.image_url ?? null,
        image_credit: p.image_credit ?? null,
        image_license: p.image_license ?? null,
      },
      rarity: r.rarity,
      duplicate: r.duplicate,
      xpGained: r.xp_gained,
      chestsAvailable: r.chests_available,
      collectionSize: r.collection_size,
    },
  };
}
