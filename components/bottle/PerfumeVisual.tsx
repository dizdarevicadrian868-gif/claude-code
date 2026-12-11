import { Bottle } from "./Bottle";

/** Shows a cleared perfume image when one exists, otherwise the abstract SVG bottle. */
export function PerfumeVisual({
  perfume,
  size,
}: {
  perfume: { slug: string; name: string; family_tags: string[]; image_url?: string | null; image_credit?: string | null };
  size: number;
}) {
  if (!perfume.image_url) return <Bottle seed={perfume.slug} tags={perfume.family_tags} size={size} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={perfume.image_url}
      alt={perfume.name}
      title={perfume.image_credit ? `Image: ${perfume.image_credit}` : undefined}
      width={size}
      height={size * 1.2}
      loading="lazy"
      decoding="async"
      className="object-contain"
      style={{ width: size, height: size * 1.2 }}
    />
  );
}
