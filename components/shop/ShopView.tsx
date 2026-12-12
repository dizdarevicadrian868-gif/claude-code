"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DEFAULT_CARD, DEV_GOLD_STEP, GOLD, SHOP_FAIR_PLAY, itemsOf, shopItem, type ShopItem } from "@/config/shop";
import { isOwned, itemAction, type ShopState } from "@/lib/shop/rules";
import { buyItem, devAddGold, equipItem } from "@/app/(tabs)/shop/actions";
import { RarityBadge } from "@/components/ui/rarity";
import { Crown } from "@/components/ui/Wordmark";
import { FramedAvatar } from "./Frame";
import { CardPreview, type CardSample } from "./CardPreview";
import { GoldAmount, GoldCoin } from "./GoldCoin";
import { BottomSheet } from "./BottomSheet";
import s from "./shop.module.css";

const DESCRIPTION: Record<string, string> = {
  "gold-classic": "Two fine gold rings set with four small diamonds.",
  "rose-pearl": "A rose-gold ring strung with twenty-four pearls.",
  obsidian: "A thick, glossy black ring with fine gold lines and a gold diamond on top.",
  "laurel-wreath": "Golden laurel leaves around your name.",
  "sapphire-halo": "A glowing blue ring with eight gems and small sparkling stars.",
  "crown-halo": "A gold ring with a crown on top, short rays and a warm glow.",
  "aurora-gold": "A gold, rose and violet ring with a dotted inner ring and small stars.",
  noir: "Near-black with gold. The classic Scent Crown card.",
  ivory: "Cream with dark text and a gold edge.",
  "velvet-rose": "Deep plum with rose gold.",
  emerald: "Deep green with gold.",
  midnight: "Navy with light blue.",
  "gold-foil": "Champagne-gold foil with dark text.",
};

type Props = {
  signedIn: boolean;
  username: string;
  gold: number;
  premium: boolean;
  owned: string[];
  equipped: { frame: string | null; card: string | null };
  memberItemId: string | null;
  sample: CardSample;
  dev: boolean;
};

export function ShopView(props: Props) {
  const router = useRouter();
  const [gold, setGold] = useState(props.gold);
  const [owned, setOwned] = useState(() => new Set(props.owned));
  const [equipped, setEquipped] = useState(props.equipped);
  const [open, setOpen] = useState<string | null>(null);
  const [earnOpen, setEarnOpen] = useState(false);

  const state: ShopState = { signedIn: props.signedIn, gold, premium: props.premium, owned, equipped };
  const frames = itemsOf("frame").filter((i) => !i.premiumOnly);
  const cards = itemsOf("card");
  const member = shopItem(props.memberItemId);
  const item = shopItem(open);

  return (
    <div className="pb-4">
      <header className="flex items-center gap-2 pt-3">
        <Link href="/profile" aria-label="Back to profile" className="-ml-2 grid h-10 w-10 place-items-center rounded-full text-ivory hover:text-gold">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <path d="M15 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <h1 className="display flex-1 text-[2rem] leading-none">Shop</h1>
        <GoldChip gold={gold} signedIn={props.signedIn} onClick={() => setEarnOpen(true)} />
      </header>

      <SectionTitle id="frames" label="Profile frames" count={frames.length + (member ? 1 : 0)} />
      <ul className="grid grid-cols-3 gap-2.5">
        {frames.map((f) => (
          <li key={f.id}>
            <Tile item={f} state={state} onOpen={() => setOpen(f.id)}>
              <FramedAvatar name={props.username} frame={f.id} size={76} />
            </Tile>
          </li>
        ))}
      </ul>

      {member && <MemberStrip item={member} state={state} username={props.username} onOpen={() => setOpen(member.id)} />}

      <SectionTitle id="cards" label="Card designs" count={cards.length} />
      <ul className="grid grid-cols-2 gap-3">
        {cards.map((c) => (
          <li key={c.id}>
            <Tile item={c} state={state} onOpen={() => setOpen(c.id)} wide>
              <CardPreview design={c.id} sample={props.sample} className="w-full" />
            </Tile>
          </li>
        ))}
      </ul>

      <p className="mt-8 flex items-start gap-2 border-t border-[#C9A96E]/15 pt-4 text-[11px] leading-relaxed text-mist">
        <GoldCoin size={14} className="mt-px" />
        {SHOP_FAIR_PLAY}
      </p>

      {item && (
        <ItemSheet
          key={item.id}
          item={item}
          state={state}
          username={props.username}
          sample={props.sample}
          onClose={() => setOpen(null)}
          onBought={(id, g) => {
            setGold(g);
            setOwned((o) => new Set(o).add(id));
            router.refresh();
          }}
          onEquipped={(kind, id) => {
            setEquipped((e) => ({ ...e, [kind]: kind === "card" && id === DEFAULT_CARD ? null : id }));
            router.refresh();
          }}
        />
      )}
      {earnOpen && <EarnSheet dev={props.dev && props.signedIn} onClose={() => setEarnOpen(false)} onAdded={() => router.refresh()} onGold={setGold} gold={gold} />}
    </div>
  );
}

function GoldChip({ gold, signedIn, onClick }: { gold: number; signedIn: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      aria-label={signedIn ? `${gold.toLocaleString("en-US")} Gold. How to earn Gold` : "How to earn Gold"}
      className="flex h-9 items-center gap-1.5 rounded-full border border-[#C9A96E]/45 bg-[#C9A96E]/[0.07] px-3 text-sm font-medium text-[#E8C98A]"
    >
      <GoldCoin size={16} />
      <span className="tabular-nums">{signedIn ? gold.toLocaleString("en-US") : "Gold"}</span>
    </button>
  );
}

function SectionTitle({ id, label, count }: { id: string; label: string; count: number }) {
  return (
    <h2 id={id} className="mb-3 mt-7 flex scroll-mt-6 items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#C9A96E]">
      <span className="shrink-0">
        {label} · {count}
      </span>
      <span className="h-px flex-1 bg-gradient-to-r from-[#C9A96E]/35 to-transparent" aria-hidden />
    </h2>
  );
}

function PriceLine({ item, state }: { item: ShopItem; state: ShopState }) {
  const owned = state.signedIn && isOwned(item, state.owned);
  const current = item.type === "frame" ? state.equipped.frame : (state.equipped.card ?? DEFAULT_CARD);
  if (owned && current === item.id) return <span className="text-[11px] text-[#E8C98A]">✓ Equipped</span>;
  if (item.isDefault) return <span className="text-[11px] text-mist">Default · free</span>;
  if (owned) return <span className="text-[11px] text-mist">Owned</span>;
  if (item.premiumOnly) return <span className="text-[11px] text-mist">With Premium</span>;
  return <GoldAmount value={item.price} className="text-[12px] text-ivory" />;
}

function Tile({ item, state, onOpen, wide, children }: { item: ShopItem; state: ShopState; onOpen: () => void; wide?: boolean; children: React.ReactNode }) {
  const current = item.type === "frame" ? state.equipped.frame : (state.equipped.card ?? DEFAULT_CARD);
  const on = state.signedIn && current === item.id;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-label={`${item.name}, ${item.tier}${on ? ", equipped" : ""}. View`}
      className={`${s.tile} flex h-full w-full flex-col items-center rounded-2xl border px-2 pb-3 text-center transition-colors ${
        wide ? "pt-3" : "pt-4"
      } ${on ? "border-[#C9A96E]/60 bg-[#C9A96E]/[0.06]" : "border-white/[0.07] bg-gradient-to-b from-white/[0.04] to-white/[0.01] hover:border-[#C9A96E]/30"}`}
    >
      <span className={wide ? "block w-full px-1" : "grid h-[84px] place-items-center"}>{children}</span>
      <span className={`mt-2.5 block font-serif italic leading-tight text-ivory ${wide ? "text-[17px]" : "text-[15px]"}`}>{item.name}</span>
      <RarityBadge rarity={item.tier} className="mt-1.5 !px-1.5 !tracking-[0.12em]" />
      <span className="mt-1.5 block">
        <PriceLine item={item} state={state} />
      </span>
    </button>
  );
}

function PremiumPill() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#E8C98A]/55 bg-[#E8C98A]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E8C98A]">
      <GoldCoin size={10} /> Premium
    </span>
  );
}

function MemberStrip({ item, state, username, onOpen }: { item: ShopItem; state: ShopState; username: string; onOpen: () => void }) {
  const claimed = state.signedIn && state.owned.has(item.id);
  return (
    <section
      aria-labelledby="member-item"
      className="relative mt-5 overflow-hidden rounded-2xl border border-[#C9A96E]/35 p-4"
      style={{ background: "linear-gradient(120deg, rgba(168,139,230,0.14), rgba(233,163,191,0.07) 45%, rgba(201,169,110,0.06))" }}
    >
      <button type="button" onClick={onOpen} aria-haspopup="dialog" className={`${s.tile} flex w-full items-center gap-4 text-left`}>
        <FramedAvatar name={username} frame={item.id} size={68} />
        <span className="min-w-0 flex-1">
          <span className="block text-[9px] font-semibold uppercase tracking-[0.22em] text-[#E8C98A]">Members&apos; item of the month</span>
          <span id="member-item" className="mt-0.5 block font-serif text-[1.6rem] italic leading-tight text-ivory">
            {item.name}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-2">
            <PremiumPill />
            <RarityBadge rarity={item.tier} className="!px-1.5 !tracking-[0.12em]" />
          </span>
        </span>
      </button>
      <p className="mt-3 text-[12px] text-mist">Included with Premium. A new one every month.</p>
      <div className="mt-3">
        {claimed ? (
          <p className="text-[12px] text-[#E8C98A]">✓ Yours to keep</p>
        ) : state.premium ? (
          <button type="button" onClick={onOpen} className="rounded-full border border-[#C9A96E]/60 px-4 py-2 text-xs font-medium text-[#E8C98A]">
            Claim
          </button>
        ) : (
          <Link
            href="/premium#join"
            className="inline-block rounded-full bg-gradient-to-r from-gold-deep via-gold to-gold-soft px-4 py-2 text-xs font-medium text-ink"
          >
            Go Premium
          </Link>
        )}
      </div>
    </section>
  );
}

function LockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function ItemSheet({
  item,
  state,
  username,
  sample,
  onClose,
  onBought,
  onEquipped,
}: {
  item: ShopItem;
  state: ShopState;
  username: string;
  sample: CardSample;
  onClose: () => void;
  onBought: (id: string, gold: number) => void;
  onEquipped: (kind: "frame" | "card", id: string | null) => void;
}) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const action = itemAction(item, state);
  const primary =
    "flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-medium transition-opacity disabled:cursor-not-allowed";
  const goldBtn = `${primary} bg-gradient-to-r from-gold-deep via-gold to-gold-soft text-ink disabled:opacity-50`;

  function buy() {
    start(async () => {
      const r = await buyItem(item.id);
      if (r.ok) {
        onBought(item.id, r.gold);
        setMsg({ text: item.premiumOnly ? "Claimed. It's yours to keep." : "Bought. It's yours." });
      } else setMsg({ text: r.error, error: true });
    });
  }
  function equip(id: string | null) {
    start(async () => {
      const r = await equipItem(item.type, id);
      if (r.ok) {
        onEquipped(item.type, id);
        setMsg({ text: id ? "Equipped." : "Frame taken off." });
      } else setMsg({ text: r.error, error: true });
    });
  }

  return (
    <BottomSheet
      onClose={onClose}
      title={
        <span className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C9A96E]">
          {item.premiumOnly ? "Members' item of the month" : item.type === "frame" ? "Profile frame" : "Card design"}
        </span>
      }
    >
      <div className="mt-2 grid place-items-center">
        {item.type === "frame" ? (
          <div className="grid h-[200px] place-items-center">
            <FramedAvatar name={username} frame={item.id} size={176} label={`${username}'s avatar in the ${item.name} frame`} />
          </div>
        ) : (
          <div className="w-[min(240px,70vw)]" role="img" aria-label={`Your share card in the ${item.name} design`}>
            <CardPreview design={item.id} sample={sample} />
          </div>
        )}
      </div>

      <p className="mt-4 text-center font-serif text-[2rem] italic leading-none text-ivory">{item.name}</p>
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
        <RarityBadge rarity={item.tier} />
        {item.premiumOnly && <PremiumPill />}
      </div>
      <p className="mx-auto mt-3 max-w-[300px] text-center text-[13px] text-mist">{DESCRIPTION[item.id]}</p>
      <p className="mt-3 text-center text-sm text-ivory">
        {item.isDefault ? (
          "Default · free"
        ) : item.premiumOnly ? (
          "Included with Premium · yours to keep once claimed"
        ) : (
          <GoldAmount value={item.price} size={15} className="text-base" />
        )}
      </p>

      <div className="mt-5">
        {action.kind === "sign_in" && (
          <Link href="/profile" className={goldBtn}>
            Sign in to buy
          </Link>
        )}
        {action.kind === "buy" && (
          <button type="button" className={goldBtn} disabled={pending} onClick={buy}>
            {pending ? (
              "Buying…"
            ) : (
              <>
                Buy for <GoldAmount value={item.price} size={15} />
              </>
            )}
          </button>
        )}
        {action.kind === "claim" && (
          <button type="button" className={goldBtn} disabled={pending} onClick={buy}>
            {pending ? "Claiming…" : "Claim with Premium"}
          </button>
        )}
        {action.kind === "need_more" && (
          <button type="button" className={`${primary} border border-white/10 text-mist`} disabled>
            <LockIcon /> Need {action.missing.toLocaleString("en-US")} more
          </button>
        )}
        {action.kind === "go_premium" && (
          <Link href="/premium#join" className={goldBtn}>
            <Crown size={13} /> Go Premium
          </Link>
        )}
        {action.kind === "unavailable" && (
          <button type="button" className={`${primary} border border-white/10 text-mist`} disabled>
            No longer offered
          </button>
        )}
        {action.kind === "equip" && (
          <button type="button" className={goldBtn} disabled={pending} onClick={() => equip(item.id)}>
            {pending ? "Equipping…" : "Equip"}
          </button>
        )}
        {action.kind === "equipped" && (
          <>
            <button type="button" className={`${primary} border border-[#C9A96E]/50 text-[#E8C98A]`} disabled>
              ✓ Equipped
            </button>
            {item.type === "frame" && (
              <button type="button" onClick={() => equip(null)} disabled={pending} className="mt-2 w-full py-2 text-xs text-mist underline-offset-4 hover:text-ivory hover:underline">
                Take off frame
              </button>
            )}
          </>
        )}
      </div>
      <p role="status" aria-live="polite" className={`mt-3 min-h-[1.25rem] text-center text-[12px] ${msg?.error ? "text-[#e08a7a]" : "text-[#E8C98A]"}`}>
        {msg?.text}
      </p>
      {action.kind === "need_more" && (
        <p className="text-center text-[11px] text-smoke">You have {state.gold.toLocaleString("en-US")} Gold. Tap the Gold chip to see how to earn more.</p>
      )}
    </BottomSheet>
  );
}

function EarnSheet({ dev, gold, onClose, onAdded, onGold }: { dev: boolean; gold: number; onClose: () => void; onAdded: () => void; onGold: (g: number) => void }) {
  const [pending, start] = useTransition();
  const rows: [string, string, number | null][] = [
    ["Duplicate perfume from a chest", `Common ${GOLD.duplicate.common} · Rare ${GOLD.duplicate.rare} · Epic ${GOLD.duplicate.epic} · Legendary ${GOLD.duplicate.legendary}`, null],
    ["Vote in the Crown Cup", "Each vote", GOLD.cupVote],
    ["Crown Voter week", "Vote on 5 of the 7 days", GOLD.crownVoter],
    ["Reach a new rank", "Once per rank", GOLD.rankUp],
  ];
  return (
    <BottomSheet onClose={onClose} title={<span className="display block text-[1.9rem] leading-none text-ivory">How to earn <span className="italic text-gold-grad">Gold</span></span>}>
      <ul className="mt-4 divide-y divide-white/[0.06] border-y border-white/[0.06]">
        {rows.map(([title, note, amount]) => (
          <li key={title} className="flex items-center justify-between gap-3 py-3">
            <span>
              <span className="block text-sm text-ivory">{title}</span>
              <span className="block text-[11px] text-mist">{note}</span>
            </span>
            {amount !== null && <GoldAmount value={amount} className="text-sm text-[#E8C98A]" />}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[12px] leading-relaxed text-mist">
        Gold is only earned by playing. It can&apos;t be bought, and Premium never gives Gold. {SHOP_FAIR_PLAY.replace("Prices in Gold, earned in the app. ", "")}
      </p>
      {dev && (
        <div className="mt-4 rounded-2xl border border-dashed border-[#e08a7a]/50 p-3">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#e08a7a]">Development only</p>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                await devAddGold();
                onGold(gold + DEV_GOLD_STEP);
                onAdded();
              })
            }
            className="mt-2 w-full rounded-full border border-[#e08a7a]/60 py-2 text-xs text-[#f0b2a6] disabled:opacity-50"
          >
            {pending ? "Adding…" : `Add ${DEV_GOLD_STEP.toLocaleString("en-US")} Gold`}
          </button>
        </div>
      )}
    </BottomSheet>
  );
}
