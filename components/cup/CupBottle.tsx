import { Bottle } from "@/components/bottle/Bottle";
import { bottleFor } from "@/lib/bottles/catalog";
import { noirBottle } from "@/lib/bottles/archetypes";
import type { SlimPerfume } from "@/lib/perfumes/slim";

/** The app's own Noir Gold bottle for a perfume (never a photo or a logo). */
export function CupBottle({ perfume, size }: { perfume: Pick<SlimPerfume, "slug" | "name" | "house" | "family_tags">; size: number }) {
  return (
    <Bottle
      spec={bottleFor({ house: perfume.house, name: perfume.name }) ?? noirBottle(perfume.slug, perfume.family_tags)}
      tags={perfume.family_tags}
      size={size}
      label=""
    />
  );
}
