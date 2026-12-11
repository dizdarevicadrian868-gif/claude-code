"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PerfumeVisual } from "@/components/bottle/PerfumeVisual";
import { RarityIcon, rarityMeta, RARITY_META } from "@/components/ui/rarity";
import { RARITIES, type Rarity } from "@/config/game";
import { toggleShowcase } from "@/app/(tabs)/profile/actions";
import type { CollectionItem } from "@/lib/game/collection";

export function CollectionTile({ item, children }: { item: CollectionItem; children?: React.ReactNode }) {
  const m = rarityMeta(item.rarity);
  return (
    <div
      className={`glass relative flex flex-col items-center rounded-2xl px-2 pb-3 pt-3 text-center ${item.rarity === "legendary" ? "shimmer" : ""}`}
      style={{ borderColor: `color-mix(in srgb, ${m.color} 40%, transparent)` }}
    >
      <PerfumeVisual perfume={item} size={52} />
      <p className="display mt-2 line-clamp-2 text-base leading-tight">{item.name}</p>
      <p className="mt-0.5 line-clamp-1 text-[10px] text-mist">{item.house}</p>
      {item.rarity && (
        <p className="mt-1.5 flex items-center gap-1 text-[9px] uppercase tracking-[0.18em]" style={{ color: m.color }}>
          <RarityIcon rarity={item.rarity} size={9} /> {m.label}
        </p>
      )}
      {item.copies > 1 && (
        <span className="absolute left-2 top-2 text-[10px] text-smoke" aria-label={`${item.copies} copies`}>
          ×{item.copies}
        </span>
      )}
      {children}
    </div>
  );
}

export function CollectionGrid({
  items,
  showcase,
  editable,
}: {
  items: CollectionItem[];
  showcase: number[];
  editable: boolean;
}) {
  const [filter, setFilter] = useState<Rarity | "all">("all");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const shown = filter === "all" ? items : items.filter((i) => i.rarity === filter);

  function pin(id: number) {
    setError(null);
    start(async () => {
      const r = await toggleShowcase(id);
      if (r.error) setError(r.error);
      else router.refresh();
    });
  }

  return (
    <div>
      <div className="no-scrollbar -mx-5 mb-4 flex gap-2 overflow-x-auto px-5" role="group" aria-label="Filter by rarity">
        {(["all", ...[...RARITIES].reverse()] as const).map((r) => {
          const count = r === "all" ? items.length : items.filter((i) => i.rarity === r).length;
          return (
            <button
              key={r}
              type="button"
              aria-pressed={filter === r}
              onClick={() => setFilter(r)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] ${
                filter === r ? "border-gold/60 text-ivory" : "border-white/10 text-mist"
              }`}
            >
              {r !== "all" && <RarityIcon rarity={r} size={10} />}
              {r === "all" ? "All" : RARITY_META[r].label} <span className="text-smoke">{count}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="mb-3 text-sm text-[#e08a7a]">
          {error}
        </p>
      )}

      <ul className="grid grid-cols-3 gap-3">
        {shown.map((item) => {
          const pinned = showcase.includes(item.id);
          return (
            <li key={item.id}>
              <CollectionTile item={item}>
                {editable && (
                  <button
                    type="button"
                    onClick={() => pin(item.id)}
                    disabled={pending}
                    aria-pressed={pinned}
                    aria-label={pinned ? `Remove ${item.name} from showcase` : `Add ${item.name} to showcase`}
                    className={`mt-2 rounded-full border px-2.5 py-1 text-[9px] uppercase tracking-[0.18em] disabled:opacity-50 ${
                      pinned ? "border-gold/60 bg-gold/15 text-gold" : "border-white/10 text-smoke"
                    }`}
                  >
                    {pinned ? "Showcased" : "Showcase"}
                  </button>
                )}
              </CollectionTile>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
