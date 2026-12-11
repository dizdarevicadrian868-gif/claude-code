import Link from "next/link";
import { getPerfumes } from "@/lib/perfumes/catalog";
import { findDupes } from "@/lib/quiz/finders";
import { MiniPerfume, formatPrice } from "@/components/cards/MiniPerfume";
import { DupeSearch } from "@/components/quiz/DupeSearch";
import { slim, type SlimPerfume } from "@/lib/perfumes/slim";

export const metadata = { title: "Dupe finder" };

function savings(a: SlimPerfume, b: SlimPerfume) {
  if (a.price_usd == null || b.price_usd == null) return undefined;
  return `About $${Math.round(a.price_usd - b.price_usd)} less than ${formatPrice(a)}`;
}

export default async function DupesPage({ searchParams }: { searchParams: Promise<{ q?: string; p?: string }> }) {
  const { q = "", p } = await searchParams;
  const all = await getPerfumes();
  const priced = all.filter((x) => x.price_usd != null);
  const picked = p ? priced.find((x) => x.slug === p) : undefined;

  if (!picked) {
    const needle = q.trim().toLowerCase();
    // Pricier perfumes first: that's where a dupe saves the most.
    const options = priced
      .filter((x) => !needle || `${x.name} ${x.house}`.toLowerCase().includes(needle))
      .sort((a, b) => (b.price_usd ?? 0) - (a.price_usd ?? 0))
      .slice(0, 15)
      .map(slim);
    return (
      <section className="pt-8">
        <Header />
        <DupeSearch initial={q} />
        <ul className="mt-4 space-y-2">
          {options.map((x) => (
            <li key={x.slug}>
              <Link href={`?p=${encodeURIComponent(x.slug)}`} scroll={false} className="block">
                <MiniPerfume perfume={x} />
              </Link>
            </li>
          ))}
          {!options.length && <p className="py-6 text-center text-sm text-mist">No perfumes match.</p>}
        </ul>
        <p className="mt-4 text-[11px] text-smoke">Only perfumes with a known retail price are listed.</p>
      </section>
    );
  }

  const res = findDupes(picked, priced);
  const pick = slim(picked);
  return (
    <section className="pt-8">
      <Header />
      <div className="mt-6 space-y-6">
        <Link href="?" scroll={false} className="text-xs text-mist">← Choose another</Link>
        <MiniPerfume perfume={pick} />
        {pick.dupe_info && (
          <p className="glass rounded-2xl p-4 text-sm text-mist">
            <span className="eyebrow mb-1 block">Notes from our list</span>
            {pick.dupe_info}
          </p>
        )}
        <div>
          <h2 className="display text-2xl">Listed alternatives</h2>
          <div className="mt-3 space-y-2">
            {res.listed.map((x) => (
              <MiniPerfume key={x.slug} perfume={slim(x)} note={savings(pick, slim(x))} />
            ))}
            {!res.listed.length && <p className="text-sm text-mist">No listed alternatives for this one yet.</p>}
          </div>
        </div>
        {res.similar.length > 0 && (
          <div>
            <h2 className="display text-2xl">Similar profile, lower price</h2>
            <p className="mt-1 text-xs text-smoke">Same scent families. Not claimed to smell alike.</p>
            <div className="mt-3 space-y-2">
              {res.similar.map((x) => (
                <MiniPerfume key={x.slug} perfume={slim(x)} note={savings(pick, slim(x))} />
              ))}
            </div>
          </div>
        )}
        <p className="border-t border-white/5 pt-4 text-[11px] leading-relaxed text-smoke">
          Dupe matches are opinions, not facts. They don&apos;t mean the products are identical or related. Prices marked ≈
          are estimates. Scent Crown has no affiliation with any brand.
        </p>
      </div>
    </section>
  );
}

function Header() {
  return (
    <>
      <p className="eyebrow">Dupe finder</p>
      <h1 className="display mt-3 text-[2.3rem]">Love it, <span className="italic text-gold-grad">for less</span></h1>
      <p className="mt-3 text-sm text-mist">Pick a perfume and see cheaper alternatives.</p>
    </>
  );
}
