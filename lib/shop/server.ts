import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { shopItem } from "@/config/shop";

export type Equipped = { frame: string | null; card: string | null };
export type ShopSnapshot = { gold: number; owned: string[]; equipped: Equipped };

const known = (kind: "frame" | "card", id: string | null | undefined) => {
  const item = shopItem(id);
  return item && item.type === kind ? item.id : null;
};

/** The signed-in player's Gold, what they own and what they wear (RLS: only their own rows). */
export async function getShopSnapshot(db: SupabaseClient, userId: string): Promise<ShopSnapshot> {
  const [wallet, owned, equipped] = await Promise.all([
    db.from("gold_wallets").select("balance").eq("user_id", userId).maybeSingle<{ balance: number }>(),
    db.from("shop_owned").select("item_id").eq("user_id", userId),
    db.from("shop_equipped").select("frame, card").eq("user_id", userId).maybeSingle<Equipped>(),
  ]);
  return {
    gold: wallet.data?.balance ?? 0,
    owned: (owned.data ?? []).map((r: { item_id: string }) => r.item_id),
    equipped: { frame: known("frame", equipped.data?.frame), card: known("card", equipped.data?.card) },
  };
}

/** The frame each player wears, for lists of players (only public profiles and your own are readable). */
export async function framesFor(db: SupabaseClient, userIds: string[]): Promise<Record<string, string>> {
  if (!userIds.length) return {};
  const { data } = await db.from("shop_equipped").select("user_id, frame").in("user_id", userIds).not("frame", "is", null);
  const out: Record<string, string> = {};
  for (const r of (data ?? []) as { user_id: string; frame: string | null }[]) {
    const id = known("frame", r.frame);
    if (id) out[r.user_id] = id;
  }
  return out;
}

export async function equippedFor(db: SupabaseClient, userId: string): Promise<Equipped> {
  const { data } = await db.from("shop_equipped").select("frame, card").eq("user_id", userId).maybeSingle<Equipped>();
  return { frame: known("frame", data?.frame), card: known("card", data?.card) };
}
