"use server";
import { revalidatePath } from "next/cache";
import { getSessionUser, supabaseAdmin } from "@/lib/supabase/server";
import { DEV_GOLD_STEP, shopItem, type ShopKind } from "@/config/shop";
import { buyError, equipError, type BuyError } from "@/lib/shop/rules";
import { getShopSnapshot } from "@/lib/shop/server";
import { getSubscription } from "@/lib/premium/status";
import { devTools } from "@/lib/cup/server";

export type BuyResult = { ok: true; gold: number } | { ok: false; error: string; code?: BuyError };
export type EquipResult = { ok: true } | { ok: false; error: string };

const MESSAGES: Record<BuyError, string> = {
  unknown_item: "That item isn't in the Shop.",
  auth: "Sign in to buy.",
  owned: "You already own this.",
  premium_only: "This one is for Premium members.",
  not_offered: "This members' item is no longer offered.",
  not_enough: "Not enough Gold yet.",
};

/**
 * Buys (or, for the members' item, claims) one Shop item. The server decides who is buying,
 * reads the price from config/shop.ts, and the database takes the Gold and hands over the item
 * in one locked transaction (shop_buy), so a double tap can never spend twice.
 */
export async function buyItem(itemId: string): Promise<BuyResult> {
  const { db, user } = await getSessionUser();
  if (!db || !user) return { ok: false, error: MESSAGES.auth, code: "auth" };
  const item = shopItem(String(itemId));
  if (!item || item.isDefault) return { ok: false, error: MESSAGES.unknown_item, code: "unknown_item" };

  const [snap, { premium }] = await Promise.all([getShopSnapshot(db, user.id), getSubscription(db, user.id)]);
  const pre = buyError(item.id, { signedIn: true, gold: snap.gold, premium, owned: new Set(snap.owned), equipped: snap.equipped });
  if (pre) return { ok: false, error: MESSAGES[pre], code: pre };

  const { data, error } = await supabaseAdmin().rpc("shop_buy", {
    p_uid: user.id,
    p_item: item.id,
    p_kind: item.type,
    p_price: item.price,
    p_premium_only: item.premiumOnly,
  });
  if (error) {
    // 23505: the same purchase raced in from another tab and lost; it was never charged twice.
    const code = (error.code === "23505" ? "owned" : error.hint) as BuyError | undefined;
    return { ok: false, error: code && MESSAGES[code] ? MESSAGES[code] : "Something went wrong. Try again.", code };
  }
  revalidatePath("/shop");
  revalidatePath("/profile");
  return { ok: true, gold: (data as { gold: number }).gold };
}

/** Wears an owned item. null takes the frame off, or puts the card back to Noir. */
export async function equipItem(kind: ShopKind, itemId: string | null): Promise<EquipResult> {
  const { db, user } = await getSessionUser();
  if (!db || !user) return { ok: false, error: "Sign in first." };
  if (kind !== "frame" && kind !== "card") return { ok: false, error: "No such slot." };
  const snap = await getShopSnapshot(db, user.id);
  if (equipError(kind, itemId, new Set(snap.owned))) return { ok: false, error: "You can only equip things you own." };
  const { error } = await db.rpc("shop_equip", { p_kind: kind, p_item: itemId });
  if (error) return { ok: false, error: error.hint === "not_owned" ? "You can only equip things you own." : "Something went wrong. Try again." };
  revalidatePath("/shop");
  revalidatePath("/profile");
  revalidatePath("/top");
  return { ok: true };
}

/** Development only: adds Gold so every item can be tried. Does nothing in production. */
export async function devAddGold(): Promise<void> {
  if (!devTools()) return;
  const { user } = await getSessionUser();
  if (!user) return;
  await supabaseAdmin().rpc("gold_credit", { p_uid: user.id, p_delta: DEV_GOLD_STEP, p_reason: "dev", p_ref: crypto.randomUUID() });
  revalidatePath("/shop");
}
