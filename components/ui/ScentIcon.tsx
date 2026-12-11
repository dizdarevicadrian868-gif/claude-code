/**
 * Scent note icons: gold-engraved medallions with a glow in the note colour (one per family).
 * The SVG lives in lib/quiz/medallion.ts so the share-card renderer can reuse it.
 * The note's name is always written next to the icon somewhere, so colour never carries meaning alone.
 */
import { medallionSvg } from "@/lib/quiz/medallion";
import { scentColor } from "@/lib/quiz/scentIconMarkup";

export { scentColor };

export function ScentIcon({ tag, size = 20, className = "" }: { tag: string; size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 [&>svg]:block [&>svg]:h-full [&>svg]:w-full ${className}`}
      style={{ width: size, height: size }}
      // Static, developer-authored SVG from medallion.ts; the tag is only used as a lookup key and id suffix.
      dangerouslySetInnerHTML={{ __html: medallionSvg(tag, tag.replace(/[^a-z]/g, "")) }}
    />
  );
}

/** Icon + label chip for a scent tag. */
export function ScentChip({ tag, label, size = 18 }: { tag: string; label?: string; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] capitalize text-mist">
      <ScentIcon tag={tag} size={size} />
      {label ?? tag}
    </span>
  );
}
