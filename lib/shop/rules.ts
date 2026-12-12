import { DEFAULT_CARD, SHOP_ITEMS, shopItem, type ShopItem, type ShopKind } from "@/config/shop";

/**
 * Pure Shop rules, shared by the page (which button to show) and the server action (what to
 * refuse before the database is asked). The database function shop_buy repeats the money and
 * ownership checks inside one transaction, so a race can never get past them.
 */

export type ShopState = {
  signedIn: boolean;
  gold: number;
  premium: boolean;
  owned: ReadonlySet<string>;
  equipped: { frame: string | null; card: string | null };
};

export type BuyError = "unknown_item" | "auth" | "owned" | "premium_only" | "not_offered" | "not_enough";

/** "2026-12" in Europe/Oslo. */
export function shopMonth(now: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Oslo", year: "numeric", month: "2-digit" }).formatToParts(now);
  return `${parts.find((p) => p.type === "year")!.value}-${parts.find((p) => p.type === "month")!.value}`;
}

/** This month's members' item: the newest one whose month has started. */
export function memberItemFor(now: Date, items: readonly ShopItem[] = SHOP_ITEMS): ShopItem | null {
  const month = shopMonth(now);
  return (
    items
      .filter((i) => i.premiumOnly && i.month && i.month <= month)
      .sort((a, b) => (a.month! < b.month! ? 1 : -1))[0] ?? null
  );
}

export const isOwned = (item: ShopItem, owned: ReadonlySet<string>) => !!item.isDefault || owned.has(item.id);

/** Why this player can't buy (or claim) the item right now, or null if they can. */
export function buyError(itemId: string, s: ShopState, now = new Date()): BuyError | null {
  const item = shopItem(itemId);
  if (!item || item.isDefault) return "unknown_item";
  if (!s.signedIn) return "auth";
  if (isOwned(item, s.owned)) return "owned";
  if (item.premiumOnly) {
    if (!s.premium) return "premium_only";
    if (memberItemFor(now)?.id !== item.id) return "not_offered";
  }
  if (s.gold < item.price) return "not_enough";
  return null;
}

/** Equip works only on things you own. null takes a frame off (or puts the card back to Noir). */
export function equipError(kind: ShopKind, itemId: string | null, owned: ReadonlySet<string>): "unknown_item" | "not_owned" | null {
  if (itemId === null) return null;
  const item = shopItem(itemId);
  if (!item || item.type !== kind) return "unknown_item";
  return isOwned(item, owned) ? null : "not_owned";
}

export type ItemAction =
  | { kind: "sign_in" }
  | { kind: "buy" }
  | { kind: "claim" }
  | { kind: "need_more"; missing: number }
  | { kind: "go_premium" }
  | { kind: "unavailable" }
  | { kind: "equip" }
  | { kind: "equipped" };

/** The one button the item sheet shows. */
export function itemAction(item: ShopItem, s: ShopState, now = new Date()): ItemAction {
  const owned = isOwned(item, s.owned);
  if (owned && s.signedIn) {
    const current = item.type === "frame" ? s.equipped.frame : (s.equipped.card ?? DEFAULT_CARD);
    return current === item.id ? { kind: "equipped" } : { kind: "equip" };
  }
  if (!s.signedIn) return { kind: "sign_in" };
  const err = buyError(item.id, s, now);
  if (err === "premium_only") return { kind: "go_premium" };
  if (err === "not_offered") return { kind: "unavailable" };
  if (err === "not_enough") return { kind: "need_more", missing: item.price - s.gold };
  return item.premiumOnly ? { kind: "claim" } : { kind: "buy" };
}

export const formatGold = (n: number) => n.toLocaleString("en-US");
