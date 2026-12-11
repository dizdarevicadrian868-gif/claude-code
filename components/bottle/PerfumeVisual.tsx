import { Bottle } from "./Bottle";

type VisualPerfume = {
  slug: string;
  name: string;
  family_tags: string[];
  image_url?: string | null;
  image_credit?: string | null;
  image_license?: string | null;
};

/**
 * A licensed photo when one exists, otherwise the abstract SVG bottle.
 * Photos sit on a soft ivory tile (most are shot on white), with the credit in the tooltip;
 * full attribution is on /credits.
 */
export function PerfumeVisual({ perfume, size }: { perfume: VisualPerfume; size: number }) {
  if (!perfume.image_url) return <Bottle seed={perfume.slug} tags={perfume.family_tags} size={size} />;
  const credit = [perfume.image_credit, perfume.image_license?.replace(/\s*\(.*\)$/, "")].filter(Boolean).join(", ");
  return (
    <span
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-xl bg-[#f4efe6] ring-1 ring-gold/25"
      style={{ width: size, height: size * 1.2 }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={perfume.image_url}
        alt={perfume.name}
        title={credit ? `Photo: ${credit}` : undefined}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-contain p-[6%] mix-blend-multiply"
      />
    </span>
  );
}
