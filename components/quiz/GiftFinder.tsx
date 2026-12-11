"use client";
import { useMemo, useState } from "react";
import { GIFT_VIBES, giftIdeas, type GiftVibe } from "@/lib/quiz/finders";
import { MiniPerfume } from "@/components/cards/MiniPerfume";
import type { SlimPerfume } from "@/lib/perfumes/slim";

const BUDGETS = [50, 100, 200, 400] as const;
const STYLES = [
  ["any", "Any"],
  ["feminine", "Feminine"],
  ["masculine", "Masculine"],
] as const;

const chip = (on: boolean) =>
  `rounded-full border px-3 py-2 text-xs ${on ? "border-gold bg-gold/10 text-gold" : "border-white/10 text-mist"}`;

export function GiftFinder({ perfumes }: { perfumes: SlimPerfume[] }) {
  const [vibe, setVibe] = useState<GiftVibe>("fresh");
  const [budget, setBudget] = useState<number>(100);
  const [style, setStyle] = useState<"any" | "masculine" | "feminine">("any");
  const ideas = useMemo(() => giftIdeas({ vibe, maxPrice: budget, style }, perfumes, 6), [vibe, budget, style, perfumes]);

  return (
    <section className="pt-8">
      <p className="eyebrow">Gift finder</p>
      <h1 className="display mt-3 text-[2.3rem]">A gift they&apos;ll <span className="italic text-gold-grad">wear</span></h1>

      <fieldset className="mt-6">
        <legend className="text-xs text-mist">Their vibe</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {(Object.keys(GIFT_VIBES) as GiftVibe[]).map((k) => (
            <button key={k} aria-pressed={vibe === k} onClick={() => setVibe(k)} className={chip(vibe === k)}>
              {GIFT_VIBES[k].label}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-5">
        <legend className="text-xs text-mist">Budget, up to</legend>
        <div className="mt-2 flex gap-2">
          {BUDGETS.map((b) => (
            <button key={b} aria-pressed={budget === b} onClick={() => setBudget(b)} className={chip(budget === b)}>
              ${b}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-5">
        <legend className="text-xs text-mist">Style</legend>
        <div className="mt-2 flex gap-2">
          {STYLES.map(([k, label]) => (
            <button key={k} aria-pressed={style === k} onClick={() => setStyle(k)} className={chip(style === k)}>
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-8 space-y-2" aria-live="polite">
        {ideas.map((p, i) => (
          <MiniPerfume key={p.slug} perfume={p} index={i + 1} />
        ))}
        {!ideas.length && <p className="py-6 text-center text-sm text-mist">Nothing in this budget yet. Try a higher one.</p>}
      </div>
      <p className="mt-6 text-[11px] text-smoke">Prices marked ≈ are estimates. Unisex scents are included in every style.</p>
    </section>
  );
}
