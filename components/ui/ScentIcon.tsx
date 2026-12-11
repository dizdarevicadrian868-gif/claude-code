/**
 * Small line icons for scent families and tags. Original drawings, 24x24, stroke-based.
 * The shapes live in lib/quiz/scentIconMarkup.ts so the share-card renderer can reuse them.
 */
import { SCENT_ICON_MARKUP, scentColor } from "@/lib/quiz/scentIconMarkup";

export { scentColor };

export function ScentIcon({
  tag,
  size = 14,
  tinted = true,
  className = "",
}: {
  tag: string;
  size?: number;
  tinted?: boolean;
  className?: string;
}) {
  const inner = SCENT_ICON_MARKUP[tag];
  if (!inner) return null;
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke={tinted ? scentColor(tag) : "currentColor"}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`shrink-0 ${className}`}
      // Static, developer-authored markup from SCENT_ICON_MARKUP; never user input.
      dangerouslySetInnerHTML={{ __html: inner }}
    />
  );
}

/** Icon + label chip for a scent tag. */
export function ScentChip({ tag, label }: { tag: string; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] capitalize text-mist">
      <ScentIcon tag={tag} size={13} />
      {label ?? tag}
    </span>
  );
}
