"use client";
import { useMemo, useState } from "react";
import { findDupes } from "@/lib/quiz/finders";
import { MiniPerfume, formatPrice } from "@/components/cards/MiniPerfume";
import type { SlimPerfume } from "@/lib/perfumes/slim";

export function DupeFinder({ perfumes }: { perfumes: SlimPerfume[] }) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<SlimPerfume | null>(null);

  // Pricier perfumes first: that's where a dupe saves the most.
  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    return perfumes
      .filter((p) => p.price_usd != null && (!q || `${p.name} ${p.house}`.toLowerCase().includes(q)))
      .sort((a, b) => (b.price_usd ?? 0) - (a.price_usd ?? 0))
      .slice(0, 12);
  }, [perfumes, query]);

  const result = useMemo(() => (picked ? findDupes(picked, perfumes) : null), [picked, perfumes]);

  return (
    <section className="pt-8">
      <p className="eyebrow">Dupe finder</p>
      <h1 className="display mt-3 text-[2.3rem]">Love it, <span className="italic text-gold-grad">for less</span></h1>
      <p className="mt-3 text-sm text-mist">Pick a perfume and see cheaper alternatives.</p>

      {!picked ? (
        <>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a perfume or house"
            aria-label="Search a perfume"
            className="glass mt-6 w-full rounded-full px-5 py-3 text-base outline-none placeholder:text-smoke focus:border-gold/50"
          />
          <ul className="mt-4 space-y-2">
            {options.map((p) => (
              <li key={p.slug}>
                <button onClick={() => setPicked(p)} className="w-full text-left">
                  <MiniPerfume perfume={p} />
                </button>
              </li>
            ))}
            {!options.length && <p className="py-6 text-center text-sm text-mist">No perfumes match.</p>}
          </ul>
        </>
      ) : (
        <div className="mt-6 space-y-6">
          <button onClick={() => setPicked(null)} className="text-xs text-mist">← Choose another</button>
          <MiniPerfume perfume={picked} />
          {picked.dupe_info && (
            <p className="glass rounded-2xl p-4 text-sm text-mist">
              <span className="eyebrow mb-1 block">Notes from our list</span>
              {picked.dupe_info}
            </p>
          )}

          <div>
            <h2 className="display text-2xl">Listed alternatives</h2>
            <div className="mt-3 space-y-2">
              {result!.listed.map((p) => (
                <MiniPerfume key={p.slug} perfume={p} note={savings(picked, p)} />
              ))}
              {!result!.listed.length && <p className="text-sm text-mist">No listed alternatives for this one yet.</p>}
            </div>
          </div>

          {result!.similar.length > 0 && (
            <div>
              <h2 className="display text-2xl">Similar profile, lower price</h2>
              <p className="mt-1 text-xs text-smoke">Same scent families. Not claimed to smell alike.</p>
              <div className="mt-3 space-y-2">
                {result!.similar.map((p) => (
                  <MiniPerfume key={p.slug} perfume={p} note={savings(picked, p)} />
                ))}
              </div>
            </div>
          )}

          <p className="border-t border-white/5 pt-4 text-[11px] leading-relaxed text-smoke">
            Dupe matches are opinions, not facts. They don&apos;t mean the products are identical or related. Prices
            marked ≈ are estimates. Scent Crown has no affiliation with any brand.
          </p>
        </div>
      )}
    </section>
  );
}

function savings(a: SlimPerfume, b: SlimPerfume) {
  if (a.price_usd == null || b.price_usd == null) return undefined;
  return `About $${Math.round(a.price_usd - b.price_usd)} less than ${formatPrice(a)}`;
}
