import { getPerfumes } from "@/lib/perfumes/catalog";
import { OCCASIONS, forOccasion, type Occasion } from "@/lib/quiz/finders";
import { MiniPerfume } from "@/components/cards/MiniPerfume";
import { ChipLink } from "@/components/quiz/Chip";
import { slim } from "@/lib/perfumes/slim";

export const metadata = { title: "Occasion mode" };

export default async function OccasionPage({ searchParams }: { searchParams: Promise<{ o?: string }> }) {
  const { o } = await searchParams;
  const occ: Occasion = o && o in OCCASIONS ? (o as Occasion) : "date";
  const list = forOccasion(occ, await getPerfumes(), 6).map(slim);

  return (
    <section className="pt-8">
      <p className="eyebrow">Occasion mode</p>
      <h1 className="display mt-3 text-[2.3rem]">The right scent, <span className="italic text-gold-grad">right now</span></h1>
      <nav className="mt-6 grid grid-cols-4 gap-2" aria-label="Occasion">
        {(Object.keys(OCCASIONS) as Occasion[]).map((k) => (
          <ChipLink key={k} href={`?o=${k}`} on={occ === k}>
            {OCCASIONS[k].label}
          </ChipLink>
        ))}
      </nav>
      <p className="mt-5 text-sm text-mist">{OCCASIONS[occ].blurb}</p>
      <div className="mt-4 space-y-2">
        {list.map((p, i) => (
          <MiniPerfume key={p.slug} perfume={p} index={i + 1} />
        ))}
      </div>
    </section>
  );
}
