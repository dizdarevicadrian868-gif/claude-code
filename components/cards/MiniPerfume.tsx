import { PerfumeVisual } from "@/components/bottle/PerfumeVisual";
import { RarityBadge, RARITY_META } from "@/components/ui/rarity";
import { ScentChip } from "@/components/ui/ScentIcon";
import type { SlimPerfume } from "@/lib/perfumes/slim";

export function formatPrice(p: Pick<SlimPerfume, "price_usd" | "is_estimated">) {
  if (p.price_usd == null) return "Price unknown";
  return `${p.is_estimated ? "≈ " : ""}$${Math.round(p.price_usd)}`;
}

/** Horizontal row used in result lists. */
export function MiniPerfume({ perfume, note, index }: { perfume: SlimPerfume; note?: string; index?: number }) {
  return (
    <div
      className="glass flex items-center gap-4 rounded-2xl p-3 pr-4"
      style={{ borderColor: `color-mix(in srgb, ${RARITY_META[perfume.rarity].color} 30%, transparent)` }}
    >
      {index != null && <span className="display w-5 text-center text-2xl text-gold">{index}</span>}
      <PerfumeVisual perfume={perfume} size={44} />
      <div className="min-w-0 flex-1">
        <p className="display truncate text-xl leading-tight">{perfume.name}</p>
        <p className="truncate text-[11px] text-mist">
          {perfume.house} · {formatPrice(perfume)}
          {perfume.is_estimated && <span className="sr-only"> (estimated)</span>}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <RarityBadge rarity={perfume.rarity} />
          {perfume.family_tags.slice(0, 2).map((t) => (
            <ScentChip key={t} tag={t} />
          ))}
          {note && <span className="text-[11px] text-smoke">{note}</span>}
        </div>
      </div>
    </div>
  );
}
