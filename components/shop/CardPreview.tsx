import { cardTheme } from "@/lib/shop/cardThemes";
import { cardBottleDataUri } from "@/lib/bottles/cardBottle";
import { glowFor } from "@/components/bottle/Bottle";
import { medallionDataUri, noteColor } from "@/lib/quiz/medallion";
import type { Axis } from "@/lib/quiz/families";

export type CardSample = { title: string; notes: { axis: Axis; value: number }[]; pct: number };

/** Shown when the player has no quiz result yet. */
export const SAMPLE_CARD: CardSample = {
  title: "The Velvet Indulgence",
  notes: [
    { axis: "sweet", value: 88 },
    { axis: "amber", value: 71 },
    { axis: "woody", value: 54 },
  ],
  pct: 97,
};

/**
 * A small, live copy of the share card (Card A: bottle, note medallions and bars, match %) in a
 * card design. Sized with container units, so the same markup works as a shop tile and as the
 * large preview in the item sheet. The real image comes from /api/scent-card with the same colours.
 */
export function CardPreview({ design, sample = SAMPLE_CARD, className = "" }: { design: string; sample?: CardSample; className?: string }) {
  const t = cardTheme(design);
  const halo = t.halo ?? glowFor(sample.notes.length ? [sample.notes[0].axis] : []);
  return (
    <div className={`@container ${className}`} aria-hidden>
      <div
        className="relative flex aspect-[1/1.08] flex-col overflow-hidden rounded-[7cqw] border p-[8cqw]"
        style={{ background: t.face, borderColor: t.border, color: t.text, boxShadow: t.light ? "inset 0 1px 0 rgba(255,255,255,0.6)" : "inset 0 1px 0 rgba(255,255,255,0.05)" }}
      >
        <div className="flex items-center justify-between">
          <span className="h-[1.6cqw] w-[26cqw] rounded-full" style={{ background: t.accent, opacity: 0.8 }} />
          <svg viewBox="0 0 24 24" className="h-[7cqw] w-[7cqw]" fill="none" stroke={t.accent} strokeWidth="1.6">
            <path d="M3 17.5 4.5 7l4.6 4.2L12 4l2.9 7.2L19.5 7 21 17.5z" />
            <path d="M3.5 20h17" />
          </svg>
        </div>
        <p className="mt-[4cqw] truncate font-serif text-[9.4cqw] italic leading-[1.1]" style={{ color: t.text }}>
          {sample.title}
        </p>
        <div className="mt-[3cqw] flex flex-1 items-center gap-[5cqw]">
          <div className="relative grid w-[36%] place-items-center">
            <span
              className="absolute aspect-square w-[120%] rounded-full"
              style={{ background: `radial-gradient(circle, ${halo}${t.light ? "99" : "66"} 0%, ${halo}00 65%)` }}
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cardBottleDataUri(halo)} alt="" className="relative w-full" />
          </div>
          <div className="flex flex-1 flex-col gap-[5.5cqw]">
            {sample.notes.map((n) => (
              <div key={n.axis} className="flex items-center gap-[2.6cqw]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={medallionDataUri(n.axis)} alt="" className="h-[9cqw] w-[9cqw]" />
                <span className="h-[1.8cqw] flex-1 overflow-hidden rounded-full" style={{ background: t.track }}>
                  <span className="block h-full rounded-full" style={{ width: `${n.value}%`, background: noteColor(n.axis) }} />
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-[3cqw] flex items-end justify-between border-t pt-[3cqw]" style={{ borderColor: t.rule }}>
          <span className="mb-[1.5cqw] h-[1.6cqw] w-[34cqw] rounded-full" style={{ background: t.muted, opacity: 0.55 }} />
          <span className="font-serif text-[10cqw] leading-none" style={{ color: t.accentSoft }}>
            {sample.pct}
            <span className="text-[5.5cqw]" style={{ color: t.muted }}>
              %
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
