"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { AXIS_COLOR, AXIS_LABEL, archetype, tagline, topAxes, type Scores } from "@/lib/quiz/families";
import type { Match } from "@/app/(tabs)/quiz/actions";
import { PerfumeVisual } from "@/components/bottle/PerfumeVisual";
import { RarityBadge, rarityMeta } from "@/components/ui/rarity";
import { Crown } from "@/components/ui/Wordmark";
import { ScentChip, ScentIcon } from "@/components/ui/ScentIcon";
import { formatPrice } from "@/components/cards/MiniPerfume";

const EASE = [0.22, 1, 0.36, 1] as const;
const pct = (m: Match) => Math.round(m.score * 100);

/** Hero of the quiz result: archetype, accord bar and top matches. */
export function DnaResult({ result, matches, onRetake }: { result: Scores; matches: Match[] | null; onRetake: () => void }) {
  const reduce = useReducedMotion();
  const top = topAxes(result, 5);
  const words = archetype(result).split(" ");
  // "The Velvet Indulgence" → "The Velvet" / "Indulgence"
  const lines = words.length > 2 ? [words.slice(0, -1).join(" "), words.at(-1)!] : [words.join(" ")];
  const total = top.reduce((sum, a) => sum + result[a], 0) || 1;
  const [first, ...rest] = matches ?? [];

  return (
    <section className="relative isolate pt-6 text-left">
      {/* Soft colour fields from the strongest accords. */}
      <div aria-hidden className="pointer-events-none absolute -inset-x-5 -top-6 -z-10 h-[380px] overflow-hidden [mask-image:linear-gradient(to_bottom,black_55%,transparent)]">
        {top.slice(0, 4).map((a, i) => (
          <motion.span
            key={a}
            className="absolute h-56 w-56 rounded-full blur-[70px]"
            style={{
              background: AXIS_COLOR[a],
              left: ["-10%", "55%", "20%", "65%"][i],
              top: ["10%", "-5%", "45%", "50%"][i],
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.55, 0.45, 0.4, 0.32][i] }}
            transition={{ duration: 1.4, delay: 0.1 * i }}
          />
        ))}
      </div>

      <div className="flex items-center justify-between">
        <p className="eyebrow flex items-center gap-2">
          <Crown size={16} /> Scent Crown
        </p>
        <button onClick={onRetake} className="rounded-full border border-white/15 bg-ink/40 px-4 py-2 text-xs text-ivory backdrop-blur">
          Retake
        </button>
      </div>

      <p className="eyebrow mt-5">Your scent DNA</p>
      <motion.h1
        className="display mt-14 text-[3.4rem] leading-[0.95] italic text-ivory"
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease: EASE }}
      >
        {lines.map((l) => (
          <span key={l} className="block">
            {l}
          </span>
        ))}
      </motion.h1>
      <p className="mt-3 text-sm text-ivory/80">{tagline(result)}</p>

      <div className="mt-14 flex h-1.5 gap-1" aria-hidden>
        {top.map((a, i) => (
          <motion.span
            key={a}
            className="h-full origin-left rounded-full"
            style={{ background: AXIS_COLOR[a], flexGrow: result[a] / total, flexBasis: 0 }}
            initial={reduce ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.8, delay: 0.4 + 0.1 * i, ease: EASE }}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5" aria-label="Family scores">
        {top.map((a) => (
          <li key={a} className="flex items-center gap-1.5 text-xs">
            <ScentIcon tag={a} size={22} />
            <span className="text-ivory">{AXIS_LABEL[a]}</span>
            <span className="tabular-nums text-mist">{result[a]}</span>
          </li>
        ))}
      </ul>

      <p className="eyebrow mt-10">Top matches</p>
      <div className="mt-3 space-y-3">
        {matches === null && (
          <>
            <div className="glass h-[132px] animate-pulse rounded-3xl" aria-hidden />
            <div className="glass h-[76px] animate-pulse rounded-2xl" aria-hidden />
          </>
        )}
        {matches?.length === 0 && <p className="text-sm text-mist">Couldn&apos;t load matches. Try again later.</p>}

        {first && (
          <Link
            href={`/p/${first.slug}`}
            className="glass flex items-center gap-4 rounded-3xl p-4"
            style={{
              background: `linear-gradient(135deg, color-mix(in srgb, ${AXIS_COLOR[top[0] ?? "amber"]} 14%, transparent), rgba(255,255,255,0.02) 60%)`,
              borderColor: `color-mix(in srgb, ${rarityMeta(first.rarity).color} 25%, rgba(255,255,255,0.08))`,
            }}
          >
            <PerfumeVisual perfume={first} size={72} />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] uppercase tracking-[0.24em] text-mist">N°1 match</p>
              <p className="display mt-0.5 truncate text-[2.1rem] leading-none italic">{first.name}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-mist">
                <span className="truncate">
                  {first.house} · {formatPrice(first)}
                </span>
                <RarityBadge rarity={first.rarity} />
              </div>
              {first.family_tags.length > 0 && (
                <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
                  {first.family_tags.slice(0, 2).map((t) => (
                    <ScentChip key={t} tag={t} />
                  ))}
                </p>
              )}
            </div>
            <div className="shrink-0 text-center">
              <p className="display text-[2.6rem] leading-none italic text-gold-grad">
                {pct(first)}
                <span className="text-lg">%</span>
              </p>
              <p className="text-[10px] uppercase tracking-[0.24em] text-mist">Match</p>
            </div>
          </Link>
        )}

        {rest.map((m) => (
          <Link key={m.slug} href={`/p/${m.slug}`} className="glass flex items-center gap-3 rounded-2xl p-3 pr-4">
            <PerfumeVisual perfume={m} size={44} />
            <div className="min-w-0 flex-1">
              <p className="display truncate text-xl leading-tight italic">{m.name}</p>
              <p className="truncate text-[11px] text-mist">{m.house}</p>
              {m.family_tags.length > 0 && (
                <p className="mt-1 flex gap-x-3">
                  {m.family_tags.slice(0, 2).map((t) => (
                    <ScentChip key={t} tag={t} size={16} />
                  ))}
                </p>
              )}
            </div>
            <p className="shrink-0 text-sm tabular-nums text-gold">
              {pct(m)}%<span className="sr-only"> match</span>
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
