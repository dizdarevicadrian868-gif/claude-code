import { Bottle } from "@/components/bottle/Bottle";
import { RarityBadge, RARITY_META } from "@/components/ui/rarity";
import type { PerfumeRow } from "@/lib/perfumes/normalize";

export function PerfumeCard({ perfume, size = "md" }: { perfume: PerfumeRow; size?: "sm" | "md" }) {
  const m = RARITY_META[perfume.rarity];
  const sm = size === "sm";
  return (
    <article
      className={`glass relative flex flex-col items-center rounded-2xl text-center ${sm ? "w-36 shrink-0 p-3" : "p-5"} ${
        perfume.rarity === "legendary" ? "shimmer" : ""
      }`}
      style={{ borderColor: `color-mix(in srgb, ${m.color} 40%, transparent)`, boxShadow: `0 0 0 0.5px ${m.glow} inset` }}
    >
      <Bottle seed={perfume.slug} tags={perfume.family_tags} size={sm ? 64 : 96} />
      <RarityBadge rarity={perfume.rarity} className="mt-2" />
      <h3 className={`display mt-2 ${sm ? "text-lg" : "text-2xl"}`}>{perfume.name}</h3>
      <p className="mt-0.5 text-[11px] tracking-wide text-mist">{perfume.house}</p>
      {!sm && perfume.family_tags.length > 0 && (
        <p className="mt-2 text-[11px] uppercase tracking-[0.2em] text-smoke">{perfume.family_tags.slice(0, 3).join(" · ")}</p>
      )}
    </article>
  );
}
