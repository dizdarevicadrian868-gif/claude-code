import { getPerfumes } from "@/lib/perfumes/catalog";
import { GIFT_VIBES, giftIdeas, type GiftVibe } from "@/lib/quiz/finders";
import { MiniPerfume } from "@/components/cards/MiniPerfume";
import { ChipLink } from "@/components/quiz/Chip";
import { slim } from "@/lib/perfumes/slim";

export const metadata = { title: "Gift finder" };

const BUDGETS = [50, 100, 200, 400] as const;
const STYLES = [
  ["any", "Any"],
  ["feminine", "Feminine"],
  ["masculine", "Masculine"],
] as const;
type Style = (typeof STYLES)[number][0];

export default async function GiftPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const vibe: GiftVibe = sp.vibe && sp.vibe in GIFT_VIBES ? (sp.vibe as GiftVibe) : "fresh";
  const budget = BUDGETS.find((b) => String(b) === sp.budget) ?? 100;
  const style: Style = STYLES.find(([k]) => k === sp.style)?.[0] ?? "any";
  const ideas = giftIdeas({ vibe, maxPrice: budget, style }, await getPerfumes(), 6).map(slim);
  const href = (next: Partial<{ vibe: string; budget: number; style: string }>) =>
    "?" + new URLSearchParams({ vibe, budget: String(budget), style, ...Object.fromEntries(Object.entries(next).map(([k, v]) => [k, String(v)])) });

  return (
    <section className="pt-8">
      <p className="eyebrow">Gift finder</p>
      <h1 className="display mt-3 text-[2.3rem]">A gift they&apos;ll <span className="italic text-gold-grad">wear</span></h1>

      <div className="mt-6">
        <p className="text-xs text-mist">Their vibe</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {(Object.keys(GIFT_VIBES) as GiftVibe[]).map((k) => (
            <ChipLink key={k} href={href({ vibe: k })} on={vibe === k}>
              {GIFT_VIBES[k].label}
            </ChipLink>
          ))}
        </div>
      </div>
      <div className="mt-5">
        <p className="text-xs text-mist">Budget, up to</p>
        <div className="mt-2 flex gap-2">
          {BUDGETS.map((b) => (
            <ChipLink key={b} href={href({ budget: b })} on={budget === b}>
              ${b}
            </ChipLink>
          ))}
        </div>
      </div>
      <div className="mt-5">
        <p className="text-xs text-mist">Style</p>
        <div className="mt-2 flex gap-2">
          {STYLES.map(([k, label]) => (
            <ChipLink key={k} href={href({ style: k })} on={style === k}>
              {label}
            </ChipLink>
          ))}
        </div>
      </div>

      <div className="mt-8 space-y-2">
        {ideas.map((p, i) => (
          <MiniPerfume key={p.slug} perfume={p} index={i + 1} />
        ))}
        {!ideas.length && <p className="py-6 text-center text-sm text-mist">Nothing in this budget yet. Try a higher one.</p>}
      </div>
      <p className="mt-6 text-[11px] text-smoke">Only perfumes with a known retail price are suggested. Unisex scents are included in every style.</p>
    </section>
  );
}
