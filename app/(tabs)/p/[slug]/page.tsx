import Link from "next/link";
import { notFound } from "next/navigation";
import { PerfumeVisual } from "@/components/bottle/PerfumeVisual";
import { RarityBadge } from "@/components/ui/rarity";
import { ScentChip } from "@/components/ui/ScentIcon";
import { formatPrice } from "@/components/cards/MiniPerfume";
import { getPerfumes } from "@/lib/perfumes/catalog";
import { GiftNote } from "@/components/premium/GiftNote";

export const revalidate = 3600;

async function find(slug: string) {
  const all = await getPerfumes();
  const p = all.find((x) => x.slug === slug);
  if (!p) return null;
  const place = all.filter((x) => x.elo > p.elo).length + 1;
  return { p, place, total: all.length };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const r = await find((await params).slug);
  return { title: r ? `${r.p.name} by ${r.p.house}` : "Perfume" };
}

const GENDER = { masculine: "Masculine", feminine: "Feminine", unisex: "Unisex" } as const;

export default async function PerfumePage({ params }: { params: Promise<{ slug: string }> }) {
  const r = await find((await params).slug);
  if (!r) notFound();
  const { p, place, total } = r;
  return (
    <article className="pt-6">
      <Link href="/search" className="text-[11px] uppercase tracking-[0.2em] text-mist hover:text-ivory">
        ← Search
      </Link>
      <div className="mt-6 flex flex-col items-center text-center">
        <PerfumeVisual perfume={p} size={140} />
        <RarityBadge rarity={p.rarity} className="mt-5" />
        <h1 className="display mt-3 text-[2.6rem] leading-none">{p.name}</h1>
        <p className="mt-2 text-sm text-mist">{p.house}</p>
        <GiftNote perfumeId={p.id} />
        {p.family_tags.length > 0 && (
          <p className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1.5">
            {p.family_tags.map((t) => (
              <ScentChip key={t} tag={t} size={26} />
            ))}
          </p>
        )}
      </div>

      <dl className="glass mt-8 grid grid-cols-3 divide-x divide-white/6 rounded-2xl py-4 text-center">
        <div>
          <dt className="text-[10px] uppercase tracking-[0.2em] text-smoke">Rating</dt>
          <dd className="display mt-1 text-2xl">{p.elo}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-[0.2em] text-smoke">Place</dt>
          <dd className="display mt-1 text-2xl">#{place}</dd>
          <dd className="sr-only">of {total}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-[0.2em] text-smoke">Price</dt>
          <dd className="display mt-1 text-2xl">{p.price_usd == null ? "–" : formatPrice(p)}</dd>
        </div>
      </dl>

      <ul className="mt-6 space-y-2 text-sm text-mist">
        <li>Style: {GENDER[p.gender as keyof typeof GENDER] ?? "Unisex"}</li>
        {p.price_basis && <li>Price source: {p.price_basis}</li>}
        {!p.rarity && <li>Unrated: no verified price yet, so it can&rsquo;t drop from chests.</li>}
        {p.dupe_info && <li>Dupe notes: {p.dupe_info}</li>}
        {p.image_credit && (
          <li className="text-[11px] text-smoke">
            Photo: {p.image_credit}, {p.image_license?.replace(/\s*\(.*\)$/, "")}. <Link href="/credits" className="underline">Credits</Link>
          </li>
        )}
      </ul>

      {p.price_usd != null && (
        <Link
          href={`/quiz/dupes?p=${encodeURIComponent(p.slug)}`}
          className="mt-8 block w-full rounded-full border border-gold/50 py-3 text-center text-sm text-gold"
        >
          Find cheaper alternatives
        </Link>
      )}
      <p className="mt-6 text-[11px] leading-relaxed text-smoke">
        Ratings come from battle votes and update about once an hour. No affiliate links, no sponsored placements.
      </p>
    </article>
  );
}
