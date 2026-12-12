import Link from "next/link";
import { PerfumeVisual } from "@/components/bottle/PerfumeVisual";
import { bodyPath } from "@/components/bottle/Bottle";
import { ARCHETYPES } from "@/lib/bottles/archetypes";
import { RarityBadge } from "@/components/ui/rarity";
import { PremiumPopup } from "@/components/premium/PremiumPopup";
import { GiftCard, GIFT_FINE_PRINT } from "@/components/premium/GiftCard";
import type { PremiumOffer } from "@/config/premium";
import type { CollectionItem } from "@/lib/game/collection";
import type { BottleSpec } from "@/lib/bottles/spec";

const GHOSTS: BottleSpec[] = [ARCHETYPES.monolith, ARCHETYPES.orb, ARCHETYPES.drop];

/** Dashed outline of an empty slot. */
function GhostBottle({ i, size = 72 }: { i: number; size?: number }) {
  const b = GHOSTS[i % GHOSTS.length];
  const top = 113 - b.h;
  const neck = b.neck ?? 4;
  const cw = b.capW ?? 20;
  return (
    <svg viewBox="0 0 100 120" width={size} height={size * 1.2} aria-hidden fill="none" stroke="rgba(201,169,110,0.42)" strokeWidth="1" strokeDasharray="3 3">
      <path d={bodyPath(b)} />
      <rect x={50 - 6} y={top - neck} width="12" height={neck} />
      {b.cap === "sphere" ? (
        <circle cx="50" cy={top - neck - cw / 2} r={cw / 2} />
      ) : b.cap === "spire" ? (
        <path d={`M${50 - cw / 2} ${top - neck}L50 ${top - neck - (b.capH ?? 20)}L${50 + cw / 2} ${top - neck}z`} />
      ) : (
        <rect x={50 - cw / 2} y={top - neck - (b.capH ?? 14)} width={cw} height={b.capH ?? 14} rx="2" />
      )}
    </svg>
  );
}

function Shelf() {
  return <div aria-hidden className="mx-1 h-px bg-gradient-to-r from-transparent via-gold/70 to-transparent shadow-[0_0_14px_1px_rgba(201,169,110,0.35)]" />;
}

function Row({ items, offset, own }: { items: (CollectionItem | null)[]; offset: number; own: boolean }) {
  return (
    <li>
      <div className="grid grid-cols-3 items-end gap-2 px-1">
        {items.map((it, i) =>
          it ? (
            <Link key={it.id} href={`/p/${it.slug}`} className="flex justify-center">
              <PerfumeVisual perfume={it} size={88} />
            </Link>
          ) : (
            <div key={`e${offset + i}`} className="flex justify-center">
              <GhostBottle i={offset + i} size={88} />
            </div>
          ),
        )}
      </div>
      <Shelf />
      <div className="grid grid-cols-3 gap-2 px-1 pb-2 pt-2 text-center">
        {items.map((it, i) =>
          it ? (
            <div key={it.id} className="min-w-0">
              <p className="display truncate text-base italic leading-tight">{it.name}</p>
              <RarityBadge rarity={it.rarity} className="mt-1.5 !gap-1 !px-1.5 !text-[8.5px] !tracking-[0.12em]" />
            </div>
          ) : (
            <p key={`l${offset + i}`} className="pt-1 text-[10px] uppercase tracking-[0.2em] text-smoke">
              {own ? "Pin below" : "Empty"}
            </p>
          ),
        )}
      </div>
    </li>
  );
}

const UNLOCK =
  "mt-4 rounded-full bg-gold px-7 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-ink shadow-[0_8px_30px_-8px_rgba(201,169,110,0.7)]";

/** The showcase shelf. Locked slots are shown to the owner only, as a Premium cosmetic. */
export function Showcase({
  pinned,
  slots,
  maxSlots,
  own,
  premium,
  offer = null,
}: {
  pinned: CollectionItem[];
  slots: number;
  maxSlots: number;
  own: boolean;
  premium: boolean;
  offer?: PremiumOffer | null;
}) {
  const filled: (CollectionItem | null)[] = Array.from({ length: slots }, (_, i) => pinned[i] ?? null);
  const rows: (CollectionItem | null)[][] = [];
  for (let i = 0; i < filled.length; i += 3) rows.push(filled.slice(i, i + 3));
  const locked = maxSlots - slots;

  return (
    <section
      aria-labelledby="showcase"
      className="glass overflow-hidden rounded-3xl border-gold/30 pt-4"
      style={{ background: "linear-gradient(180deg, rgba(201,169,110,0.08), rgba(255,255,255,0.01) 45%)" }}
    >
      <div className="flex items-baseline justify-between px-5">
        <h2 id="showcase" className="eyebrow">
          Showcase
        </h2>
        <span className="text-[11px] text-mist">
          {pinned.length} of {slots} slots
        </span>
      </div>
      <ul className="mt-4 space-y-4 px-3" role="list">
        {rows.map((r, i) => (
          <Row key={i} items={r} offset={i * 3} own={own} />
        ))}
      </ul>

      {own && !premium && locked > 0 && (
        <div className="relative mt-2 border-t border-white/5 px-3 pb-6 pt-4">
          <div aria-hidden className="grid grid-cols-3 gap-y-3 opacity-80 [mask-image:linear-gradient(to_bottom,black,transparent)]">
            {Array.from({ length: locked }, (_, i) => (
              <div key={i} className="flex justify-center">
                <GhostBottle i={i + 1} size={64} />
              </div>
            ))}
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="grid h-11 w-11 place-items-center rounded-full border border-gold/40 bg-ink/70 text-gold" aria-hidden>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <rect x="5" y="11" width="14" height="9" rx="2" />
                <path d="M8 11V8a4 4 0 0 1 8 0v3" />
              </svg>
            </span>
            <p className="display mt-3 text-2xl italic">{locked} more slots</p>
            {offer ? (
              <PremiumPopup offer={offer} giftCard={<GiftCard compact />} finePrint={GIFT_FINE_PRINT} className={UNLOCK}>
                Unlock with Premium
              </PremiumPopup>
            ) : (
              <Link href="/premium" className={UNLOCK}>
                Unlock with Premium
              </Link>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
