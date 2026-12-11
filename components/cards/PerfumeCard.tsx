import { PerfumeVisual } from "@/components/bottle/PerfumeVisual";
import { ScentIcon } from "@/components/ui/ScentIcon";
import { RarityBadge, rarityMeta } from "@/components/ui/rarity";
import { ScentChip } from "@/components/ui/ScentIcon";
import type { PerfumeRow } from "@/lib/perfumes/normalize";

export function PerfumeCard({ perfume, size = "md" }: { perfume: PerfumeRow; size?: "sm" | "md" }) {
  const m = rarityMeta(perfume.rarity);
  const sm = size === "sm";
  return (
    <article
      className={`glass relative flex flex-col items-center rounded-2xl text-center ${sm ? "w-36 shrink-0 p-3" : "p-5"} ${
        perfume.rarity === "legendary" ? "shimmer" : ""
      }`}
      style={{ borderColor: `color-mix(in srgb, ${m.color} 40%, transparent)`, boxShadow: `0 0 0 0.5px ${m.glow} inset` }}
    >
      <PerfumeVisual perfume={perfume} size={sm ? 64 : 96} />
      <RarityBadge rarity={perfume.rarity} className="mt-2" />
      <h3 className={`display mt-2 ${sm ? "text-lg" : "text-2xl"}`}>{perfume.name}</h3>
      <p className="mt-0.5 text-[11px] tracking-wide text-mist">{perfume.house}</p>
      {sm && perfume.family_tags.length > 0 && (
        <p className="mt-1.5 flex justify-center gap-1.5" role="img" aria-label={`Scent: ${perfume.family_tags.slice(0, 3).join(", ")}`}>
          {perfume.family_tags.slice(0, 3).map((t) => (
            <ScentIcon key={t} tag={t} size={20} />
          ))}
        </p>
      )}
      {!sm && perfume.family_tags.length > 0 && (
        <p className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1">
          {perfume.family_tags.slice(0, 3).map((t) => (
            <ScentChip key={t} tag={t} />
          ))}
        </p>
      )}
    </article>
  );
}
